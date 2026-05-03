require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const axios = require('axios');
const cron = require('node-cron');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Tuya API Configuration
const TUYA_CONFIG = {
  accessId: process.env.TUYA_ACCESS_ID,
  accessSecret: process.env.TUYA_ACCESS_SECRET,
  uid: process.env.TUYA_UID,
  region: process.env.TUYA_REGION || 'us',
  baseUrl: {
    us: 'https://openapi.tuyaus.com',
    eu: 'https://openapi.tuyaeu.com',
    cn: 'https://openapi.tuyacn.com',
    in: 'https://openapi.tuyain.com'
  }
};

// In-memory storage for scheduled tasks
let scheduledTasks = [];
let cronJobs = [];

// Helper: Get Tuya API base URL
function getTuyaBaseUrl() {
  return TUYA_CONFIG.baseUrl[TUYA_CONFIG.region] || TUYA_CONFIG.baseUrl.us;
}

// Helper: Generate Tuya API signature
function generateTuyaSignature(method, path, params = {}, body = '') {
  const timestamp = Date.now().toString();
  const nonce = '';
  
  // Sort query parameters
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');
  
  const queryString = sortedParams ? `?${sortedParams}` : '';
  const contentHash = crypto.createHash('sha256').update(body).digest('hex');
  
  const stringToSign = [
    method.toUpperCase(),
    contentHash,
    '',
    path + queryString
  ].join('\n');
  
  const signStr = TUYA_CONFIG.accessId + timestamp + nonce + stringToSign;
  const signature = crypto
    .createHmac('sha256', TUYA_CONFIG.accessSecret)
    .update(signStr)
    .digest('hex')
    .toUpperCase();
  
  return {
    timestamp,
    signature,
    nonce
  };
}

// Helper: Make Tuya API request
async function tuyaApiRequest(method, endpoint, body = null, params = {}) {
  const path = endpoint;
  const bodyString = body ? JSON.stringify(body) : '';
  const { timestamp, signature, nonce } = generateTuyaSignature(method, path, params, bodyString);
  
  const headers = {
    'client_id': TUYA_CONFIG.accessId,
    'sign': signature,
    't': timestamp,
    'sign_method': 'HMAC-SHA256',
    'nonce': nonce,
    'Content-Type': 'application/json'
  };
  
  const url = getTuyaBaseUrl() + path;
  
  try {
    const response = await axios({
      method,
      url,
      headers,
      data: body,
      params
    });
    
    return response.data;
  } catch (error) {
    console.error('Tuya API Error:', error.response?.data || error.message);
    throw error;
  }
}

// API Routes

// Get all devices
app.get('/api/devices', async (req, res) => {
  try {
    const endpoint = `/v1.0/users/${TUYA_CONFIG.uid}/devices`;
    const result = await tuyaApiRequest('GET', endpoint);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch devices', details: error.message });
  }
});

// Get device status
app.get('/api/devices/:deviceId/status', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const endpoint = `/v1.0/devices/${deviceId}/status`;
    const result = await tuyaApiRequest('GET', endpoint);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch device status', details: error.message });
  }
});

// Send command to device
app.post('/api/devices/:deviceId/commands', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { commands } = req.body;
    
    const endpoint = `/v1.0/devices/${deviceId}/commands`;
    const body = { commands };
    
    const result = await tuyaApiRequest('POST', endpoint, body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to send command', details: error.message });
  }
});

// Get Shabbat times from Hebcal API
app.get('/api/shabbat-times', async (req, res) => {
  try {
    const city = process.env.SHABBAT_CITY || 'Jerusalem';
    const country = process.env.SHABBAT_COUNTRY || 'IL';
    const candleLighting = process.env.CANDLE_LIGHTING_OFFSET || 18;
    const havdalah = process.env.HAVDALAH_OFFSET || 42;
    
    const response = await axios.get('https://www.hebcal.com/shabbat', {
      params: {
        cfg: 'json',
        geo: 'city',
        city: city,
        geonameid: city === 'Jerusalem' ? '281184' : undefined,
        m: havdalah,
        b: candleLighting
      }
    });
    
    const items = response.data.items;
    const candleLightingTime = items.find(item => item.category === 'candles');
    const havdalahTime = items.find(item => item.category === 'havdalah');
    
    res.json({
      success: true,
      title: response.data.title,
      date: response.data.date,
      candleLighting: candleLightingTime,
      havdalah: havdalahTime,
      location: response.data.location
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch Shabbat times', details: error.message });
  }
});

// Get scheduled tasks
app.get('/api/scheduled-tasks', (req, res) => {
  res.json({ success: true, tasks: scheduledTasks });
});

// Add scheduled task
app.post('/api/scheduled-tasks', (req, res) => {
  try {
    const { name, deviceId, deviceName, action, executeAt, type, commands } = req.body;
    
    const task = {
      id: Date.now().toString(),
      name,
      deviceId,
      deviceName,
      action,
      executeAt,
      type, // 'simple' or 'scenario'
      commands: commands || [{ code: 'switch_led', value: action === 'ON' }],
      status: 'scheduled',
      createdAt: new Date().toISOString()
    };
    
    scheduledTasks.push(task);
    
    // Schedule the task
    scheduleTask(task);
    
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ error: 'Failed to schedule task', details: error.message });
  }
});

// Delete scheduled task
app.delete('/api/scheduled-tasks/:taskId', (req, res) => {
  try {
    const { taskId } = req.params;
    const taskIndex = scheduledTasks.findIndex(t => t.id === taskId);
    
    if (taskIndex === -1) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Cancel cron job
    const jobIndex = cronJobs.findIndex(j => j.taskId === taskId);
    if (jobIndex !== -1) {
      cronJobs[jobIndex].job.stop();
      cronJobs.splice(jobIndex, 1);
    }
    
    scheduledTasks.splice(taskIndex, 1);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete task', details: error.message });
  }
});

// Helper: Schedule a task with node-cron
function scheduleTask(task) {
  const executeDate = new Date(task.executeAt);
  const now = new Date();
  
  if (executeDate <= now) {
    console.log(`Task ${task.id} is in the past, skipping`);
    return;
  }
  
  // Convert to cron format: minute hour day month dayOfWeek
  const minute = executeDate.getMinutes();
  const hour = executeDate.getHours();
  const day = executeDate.getDate();
  const month = executeDate.getMonth() + 1;
  
  const cronExpression = `${minute} ${hour} ${day} ${month} *`;
  
  const job = cron.schedule(cronExpression, async () => {
    console.log(`Executing task ${task.id}: ${task.name}`);
    
    try {
      await tuyaApiRequest('POST', `/v1.0/devices/${task.deviceId}/commands`, {
        commands: task.commands
      });
      
      // Update task status
      const taskRef = scheduledTasks.find(t => t.id === task.id);
      if (taskRef) {
        taskRef.status = 'executed';
        taskRef.executedAt = new Date().toISOString();
      }
      
      console.log(`Task ${task.id} executed successfully`);
    } catch (error) {
      console.error(`Failed to execute task ${task.id}:`, error.message);
      const taskRef = scheduledTasks.find(t => t.id === task.id);
      if (taskRef) {
        taskRef.status = 'failed';
        taskRef.error = error.message;
      }
    }
  }, {
    timezone: "Asia/Jerusalem"
  });
  
  cronJobs.push({ taskId: task.id, job });
  console.log(`Task ${task.id} scheduled for ${executeDate.toISOString()}`);
}

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Tuya Shabbat Dashboard running on http://localhost:${PORT}`);
  console.log(`📍 Region: ${TUYA_CONFIG.region}`);
  console.log(`🕯️  Shabbat city: ${process.env.SHABBAT_CITY || 'Jerusalem'}`);
});
