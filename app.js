const API_BASE = 'http://localhost:3000/api';

let devices = [];
let shabbatTimes = null;
let scheduledTasks = [];

// Tab switching
function switchTab(tab) {
    const tabs = ['manual', 'shabbat'];
    tabs.forEach(t => {
        const content = document.getElementById(`content-${t}`);
        const button = document.getElementById(`tab-${t}`);
        
        if (t === tab) {
            content.classList.remove('hidden');
            button.classList.remove('tab-inactive');
            button.classList.add('tab-active');
        } else {
            content.classList.add('hidden');
            button.classList.remove('tab-active');
            button.classList.add('tab-inactive');
        }
    });
    
    // Load data when switching to tab
    if (tab === 'manual') {
        loadDevices();
    } else if (tab === 'shabbat') {
        loadShabbatTimes();
        loadScheduledTasks();
        loadDevicesForScheduling();
    }
}

// Load devices
async function loadDevices() {
    const container = document.getElementById('devices-container');
    const loading = document.getElementById('loading');
    
    loading.classList.remove('hidden');
    container.innerHTML = '';
    
    try {
        const response = await fetch(`${API_BASE}/devices`);
        const data = await response.json();
        
        if (data.success && data.result) {
            devices = data.result;
            
            if (devices.length === 0) {
                container.innerHTML = '<div class="col-span-full text-center py-12 text-gray-500"><i class="fas fa-inbox text-5xl mb-4"></i><p>Aucun appareil trouvé</p></div>';
            } else {
                devices.forEach(device => {
                    container.appendChild(createDeviceCard(device));
                });
            }
        } else {
            container.innerHTML = '<div class="col-span-full text-center py-12 text-red-500"><i class="fas fa-exclamation-triangle text-5xl mb-4"></i><p>Erreur de chargement</p></div>';
        }
    } catch (error) {
        console.error('Error loading devices:', error);
        container.innerHTML = '<div class="col-span-full text-center py-12 text-red-500"><i class="fas fa-exclamation-triangle text-5xl mb-4"></i><p>Erreur réseau</p></div>';
    } finally {
        loading.classList.add('hidden');
    }
}

// Create device card
function createDeviceCard(device) {
    const card = document.createElement('div');
    card.className = 'device-card bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl p-6 shadow-lg';
    
    // Get device status
    const switchStatus = device.status?.find(s => s.code === 'switch_led' || s.code === 'switch_1');
    const isOn = switchStatus?.value || false;
    
    // Get brightness if available
    const brightness = device.status?.find(s => s.code === 'bright_value' || s.code === 'bright_value_v2');
    const hasBrightness = brightness !== undefined;
    
    // Icon based on device type
    let icon = 'fa-plug';
    if (device.category === 'dj' || device.name.toLowerCase().includes('lumi')) {
        icon = 'fa-lightbulb';
    } else if (device.name.toLowerCase().includes('prise')) {
        icon = 'fa-plug';
    }
    
    card.innerHTML = `
        <div class="flex items-start justify-between mb-4">
            <div class="flex-1">
                <div class="flex items-center mb-2">
                    <i class="fas ${icon} text-3xl ${isOn ? 'text-yellow-500' : 'text-gray-400'} mr-3"></i>
                    <h3 class="text-xl font-bold text-gray-800">${device.name}</h3>
                </div>
                <p class="text-sm text-gray-600">${device.product_name || 'Appareil Tuya'}</p>
                <p class="text-xs text-gray-500 mt-1">ID: ${device.id.substring(0, 12)}...</p>
            </div>
            <div class="flex items-center">
                <span class="text-xs ${device.online ? 'text-green-600 bg-green-100' : 'text-red-600 bg-red-100'} px-2 py-1 rounded-full">
                    ${device.online ? '● En ligne' : '● Hors ligne'}
                </span>
            </div>
        </div>
        
        <div class="flex items-center justify-between">
            <span class="text-gray-700 font-semibold">État</span>
            <label class="switch">
                <input type="checkbox" ${isOn ? 'checked' : ''} 
                    onchange="toggleDevice('${device.id}', this.checked)"
                    ${!device.online ? 'disabled' : ''}>
                <span class="slider"></span>
            </label>
        </div>
        
        ${hasBrightness ? `
            <div class="mt-4">
                <label class="text-gray-700 font-semibold mb-2 block">Luminosité</label>
                <input type="range" min="10" max="1000" value="${brightness.value}" 
                    class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    onchange="setBrightness('${device.id}', this.value)"
                    ${!device.online || !isOn ? 'disabled' : ''}>
                <div class="text-center text-sm text-gray-600 mt-1">${Math.round(brightness.value / 10)}%</div>
            </div>
        ` : ''}
    `;
    
    return card;
}

// Toggle device on/off
async function toggleDevice(deviceId, state) {
    try {
        const response = await fetch(`${API_BASE}/devices/${deviceId}/commands`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                commands: [
                    { code: 'switch_led', value: state },
                    { code: 'switch_1', value: state }
                ]
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            console.log('Device toggled successfully');
            // Reload devices to update UI
            setTimeout(loadDevices, 500);
        }
    } catch (error) {
        console.error('Error toggling device:', error);
        alert('Erreur lors du changement d\'état');
    }
}

// Set brightness
async function setBrightness(deviceId, value) {
    try {
        const response = await fetch(`${API_BASE}/devices/${deviceId}/commands`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                commands: [
                    { code: 'bright_value', value: parseInt(value) },
                    { code: 'bright_value_v2', value: parseInt(value) }
                ]
            })
        });
        
        if (!response.ok) {
            throw new Error('Failed to set brightness');
        }
        
        console.log('Brightness set successfully');
    } catch (error) {
        console.error('Error setting brightness:', error);
    }
}

// Load Shabbat times
async function loadShabbatTimes() {
    const container = document.getElementById('shabbat-times');
    container.innerHTML = '<div class="col-span-full text-center"><i class="fas fa-spinner fa-spin text-2xl"></i></div>';
    
    try {
        const response = await fetch(`${API_BASE}/shabbat-times`);
        const data = await response.json();
        
        if (data.success) {
            shabbatTimes = data;
            
            const candleDate = new Date(data.candleLighting.date);
            const havdalahDate = new Date(data.havdalah.date);
            
            container.innerHTML = `
                <div class="bg-white bg-opacity-20 rounded-lg p-4">
                    <div class="flex items-center mb-2">
                        <i class="fas fa-candle-holder text-2xl mr-3"></i>
                        <div>
                            <h3 class="font-bold text-lg">Allumage des bougies</h3>
                            <p class="text-sm opacity-90">${data.candleLighting.title}</p>
                        </div>
                    </div>
                    <p class="text-2xl font-bold mt-2">${formatTime(candleDate)}</p>
                    <p class="text-sm opacity-75">${formatDate(candleDate)}</p>
                </div>
                
                <div class="bg-white bg-opacity-20 rounded-lg p-4">
                    <div class="flex items-center mb-2">
                        <i class="fas fa-star text-2xl mr-3"></i>
                        <div>
                            <h3 class="font-bold text-lg">Havdalah</h3>
                            <p class="text-sm opacity-90">${data.havdalah.title}</p>
                        </div>
                    </div>
                    <p class="text-2xl font-bold mt-2">${formatTime(havdalahDate)}</p>
                    <p class="text-sm opacity-75">${formatDate(havdalahDate)}</p>
                </div>
            `;
            
            // Set default times in form
            if (data.candleLighting && data.havdalah) {
                const candleTime = new Date(candleDate.getTime() - 2 * 60 * 60 * 1000); // 2h before
                const afterHavdalah = new Date(havdalahDate.getTime() + 2 * 60 * 60 * 1000); // 2h after
                
                document.getElementById('task-time').value = formatDateTimeLocal(candleTime);
            }
        }
    } catch (error) {
        console.error('Error loading Shabbat times:', error);
        container.innerHTML = '<div class="col-span-full text-center text-red-200">Erreur de chargement</div>';
    }
}

// Load devices for scheduling dropdown
async function loadDevicesForScheduling() {
    const select = document.getElementById('task-device');
    
    try {
        const response = await fetch(`${API_BASE}/devices`);
        const data = await response.json();
        
        if (data.success && data.result) {
            select.innerHTML = '<option value="">Sélectionner un appareil</option>';
            data.result.forEach(device => {
                const option = document.createElement('option');
                option.value = JSON.stringify({ id: device.id, name: device.name });
                option.textContent = device.name;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading devices for scheduling:', error);
    }
}

// Load scheduled tasks
async function loadScheduledTasks() {
    const container = document.getElementById('tasks-container');
    container.innerHTML = '<div class="text-center py-4"><i class="fas fa-spinner fa-spin text-2xl text-purple-600"></i></div>';
    
    try {
        const response = await fetch(`${API_BASE}/scheduled-tasks`);
        const data = await response.json();
        
        if (data.success) {
            scheduledTasks = data.tasks;
            
            if (scheduledTasks.length === 0) {
                container.innerHTML = '<div class="text-center py-12 text-gray-500"><i class="fas fa-calendar-xmark text-5xl mb-4"></i><p>Aucune tâche programmée</p></div>';
            } else {
                container.innerHTML = '';
                scheduledTasks
                    .sort((a, b) => new Date(a.executeAt) - new Date(b.executeAt))
                    .forEach(task => {
                        container.appendChild(createTaskCard(task));
                    });
            }
        }
    } catch (error) {
        console.error('Error loading scheduled tasks:', error);
        container.innerHTML = '<div class="text-center py-12 text-red-500">Erreur de chargement</div>';
    }
}

// Create task card
function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card bg-gray-50 rounded-lg p-4';
    
    const executeDate = new Date(task.executeAt);
    const isPast = executeDate < new Date();
    
    let statusClass = 'bg-blue-100 text-blue-600';
    let statusIcon = 'fa-clock';
    
    if (task.status === 'executed') {
        statusClass = 'bg-green-100 text-green-600';
        statusIcon = 'fa-check-circle';
    } else if (task.status === 'failed') {
        statusClass = 'bg-red-100 text-red-600';
        statusIcon = 'fa-exclamation-circle';
    } else if (isPast) {
        statusClass = 'bg-gray-100 text-gray-600';
        statusIcon = 'fa-history';
    }
    
    card.innerHTML = `
        <div class="flex items-start justify-between">
            <div class="flex-1">
                <div class="flex items-center mb-2">
                    <i class="fas ${task.type === 'scenario' ? 'fa-layer-group' : 'fa-bolt'} text-purple-600 mr-2"></i>
                    <h3 class="font-bold text-gray-800">${task.name}</h3>
                </div>
                <p class="text-sm text-gray-600 mb-1">
                    <i class="fas fa-lightbulb mr-1"></i>${task.deviceName}
                </p>
                <p class="text-sm text-gray-600 mb-1">
                    <i class="fas fa-calendar mr-1"></i>${formatDateTime(executeDate)}
                </p>
                <p class="text-sm text-gray-600">
                    <i class="fas fa-power-off mr-1"></i>Action: ${task.action}
                </p>
            </div>
            <div class="flex flex-col items-end space-y-2">
                <span class="${statusClass} px-3 py-1 rounded-full text-xs font-semibold">
                    <i class="fas ${statusIcon} mr-1"></i>${task.status}
                </span>
                ${task.status === 'scheduled' && !isPast ? `
                    <button onclick="deleteTask('${task.id}')" class="text-red-600 hover:text-red-800 text-sm">
                        <i class="fas fa-trash mr-1"></i>Supprimer
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    
    return card;
}

// Delete task
async function deleteTask(taskId) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette tâche ?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/scheduled-tasks/${taskId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadScheduledTasks();
        } else {
            alert('Erreur lors de la suppression');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
        alert('Erreur réseau');
    }
}

// Task form handling
document.getElementById('task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const taskType = document.querySelector('input[name="taskType"]:checked').value;
    const taskName = document.getElementById('task-name').value;
    
    if (!taskName) {
        alert('Veuillez entrer un nom pour la tâche');
        return;
    }
    
    let taskData;
    
    if (taskType === 'simple') {
        const deviceJson = document.getElementById('task-device').value;
        const action = document.getElementById('task-action').value;
        const time = document.getElementById('task-time').value;
        
        if (!deviceJson || !time) {
            alert('Veuillez remplir tous les champs');
            return;
        }
        
        const device = JSON.parse(deviceJson);
        
        taskData = {
            name: taskName,
            deviceId: device.id,
            deviceName: device.name,
            action: action,
            executeAt: new Date(time).toISOString(),
            type: 'simple',
            commands: [
                { code: 'switch_led', value: action === 'ON' },
                { code: 'switch_1', value: action === 'ON' }
            ]
        };
    } else {
        // Scenario handling (simplified for now)
        alert('Les scénarios seront disponibles prochainement');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/scheduled-tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taskData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Tâche programmée avec succès !');
            document.getElementById('task-form').reset();
            loadScheduledTasks();
        } else {
            alert('Erreur lors de la programmation');
        }
    } catch (error) {
        console.error('Error scheduling task:', error);
        alert('Erreur réseau');
    }
});

// Task type switching
document.querySelectorAll('input[name="taskType"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
        const simpleFields = document.getElementById('simple-task-fields');
        const scenarioFields = document.getElementById('scenario-fields');
        
        if (e.target.value === 'simple') {
            simpleFields.classList.remove('hidden');
            scenarioFields.classList.add('hidden');
        } else {
            simpleFields.classList.add('hidden');
            scenarioFields.classList.remove('hidden');
        }
    });
});

// Utility functions
function formatTime(date) {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function formatDate(date) {
    return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function formatDateTime(date) {
    return date.toLocaleString('fr-FR', { 
        weekday: 'short', 
        day: 'numeric', 
        month: 'short',
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function formatDateTimeLocal(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    loadDevices();
});
