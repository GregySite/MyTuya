# 🕯️ Tuya Shabbat Dashboard

Dashboard personnalisé pour contrôler vos appareils Tuya IoT avec support de la programmation Shabbat.

## ✨ Fonctionnalités

### Contrôle Manuel
- ✅ Visualisation de tous vos appareils Tuya
- 🔄 Switch On/Off instantané
- 💡 Contrôle de la luminosité (pour appareils compatibles)
- 📊 Statut en temps réel (en ligne/hors ligne)
- 🎨 Interface moderne avec cards et icônes

### Programmation Shabbat
- 🕐 Récupération automatique des horaires de Shabbat via Hebcal API
- 📅 Affichage de l'allumage des bougies et Havdalah
- ⚡ Actions simples : programmer ON/OFF d'un appareil à une heure précise
- 🎯 Scénarios complets : créer des séquences d'actions multiples
- 📋 Gestion des tâches programmées avec statuts
- ⏰ Exécution automatique via cron jobs

## 🚀 Installation

### Prérequis
- Node.js v16+ installé
- Compte Tuya IoT Platform avec Access ID et Secret
- Appareils Tuya configurés dans votre compte

### Étapes

1. **Cloner ou télécharger le projet**
```bash
cd tuya-shabbat-dashboard
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configurer les variables d'environnement**

Créez un fichier `.env` à la racine du projet (copiez `.env.example`) :

```env
# Tuya IoT Platform Credentials
TUYA_ACCESS_ID=votre_access_id
TUYA_ACCESS_SECRET=votre_access_secret
TUYA_UID=votre_user_id
TUYA_REGION=eu
# Regions disponibles: us, eu, cn, in

# Server Configuration
PORT=3000

# Shabbat Configuration
SHABBAT_CITY=Jerusalem
SHABBAT_COUNTRY=IL
CANDLE_LIGHTING_OFFSET=18
# Minutes avant le coucher du soleil pour l'allumage (défaut: 18)

HAVDALAH_OFFSET=42
# Minutes après le coucher du soleil pour Havdalah (défaut: 42 pour Jerusalem)
```

4. **Obtenir vos credentials Tuya**

Si vous ne les avez pas encore :
- Connectez-vous sur https://iot.tuya.com/
- Allez dans "Cloud" → "Development"
- Créez un projet "Smart Home" si nécessaire
- Récupérez votre **Access ID** et **Access Secret**
- Obtenez votre **UID** dans l'onglet "Devices" ou "Users"

5. **Lancer le serveur**
```bash
npm start
```

ou en mode développement avec auto-reload :
```bash
npm run dev
```

6. **Accéder au dashboard**

Ouvrez votre navigateur sur : **http://localhost:3000**

## 📖 Utilisation

### Onglet "Contrôle Manuel"

1. Cliquez sur **"Actualiser"** pour charger vos appareils
2. Utilisez les **switches** pour allumer/éteindre
3. Ajustez la **luminosité** avec les sliders (si disponible)

### Onglet "Programmation Shabbat"

#### Horaires automatiques
- Les horaires de Shabbat s'affichent automatiquement pour votre ville
- Cliquez sur **"Actualiser les horaires"** pour recharger

#### Programmer une action simple
1. Choisissez **"Action simple"**
2. Entrez un nom (ex: "Allumer salon vendredi soir")
3. Sélectionnez l'appareil
4. Choisissez l'action (ON/OFF)
5. Définissez l'heure d'exécution
6. Cliquez sur **"Programmer la tâche"**

#### Programmer un scénario complet
1. Choisissez **"Scénario complet"**
2. Ajoutez plusieurs actions avec horaires différents
3. Créez des séquences complexes (ex: lumières salon ON 18h, chambre ON 18h30, tout OFF samedi 21h)

#### Gérer les tâches
- Visualisez toutes vos tâches programmées
- Statuts : `scheduled`, `executed`, `failed`
- Supprimez les tâches non exécutées

## 🏗️ Architecture Technique

### Backend (Node.js/Express)
- **Authentification Tuya** : signature HMAC-SHA256 pour chaque requête API
- **Routes principales** :
  - `GET /api/devices` : liste tous les appareils
  - `GET /api/devices/:id/status` : statut d'un appareil
  - `POST /api/devices/:id/commands` : envoyer une commande
  - `GET /api/shabbat-times` : horaires Shabbat via Hebcal
  - `GET/POST/DELETE /api/scheduled-tasks` : gestion des tâches

### Frontend (HTML/CSS/JS)
- **Tailwind CSS** pour le design
- **Font Awesome** pour les icônes
- **Fetch API** pour les appels backend
- **Onglets dynamiques** avec gestion d'état

### Programmation
- **node-cron** pour l'exécution automatique
- **Timezone** configurée sur "Asia/Jerusalem"
- **Stockage en mémoire** (redémarrage = perte des tâches)

## 🔧 Personnalisation

### Changer la ville pour Shabbat
Modifiez dans `.env` :
```env
SHABBAT_CITY=TelAviv
SHABBAT_COUNTRY=IL
```

### Changer les offsets
```env
CANDLE_LIGHTING_OFFSET=20  # 20 minutes avant coucher soleil
HAVDALAH_OFFSET=50         # 50 minutes après (ex: Tel Aviv)
```

### Ajouter une persistance
Pour ne pas perdre les tâches au redémarrage, implémentez :
- Base de données (MongoDB, PostgreSQL)
- Fichier JSON local
- Redis pour le stockage temporaire

## 🐛 Troubleshooting

### Erreur "Failed to fetch devices"
- Vérifiez vos credentials dans `.env`
- Assurez-vous que votre région est correcte
- Testez votre Access ID/Secret sur la console Tuya

### Les tâches ne s'exécutent pas
- Vérifiez que le serveur est en cours d'exécution
- Les tâches passées ne s'exécutent pas
- Redémarrer le serveur efface toutes les tâches programmées

### Appareils hors ligne
- Vérifiez la connexion WiFi de vos appareils
- Redémarrez l'appareil physiquement
- Vérifiez dans l'app Tuya Smart

## 📝 Améliorations futures

- [ ] Persistance des tâches (base de données)
- [ ] Notifications push quand une tâche s'exécute
- [ ] Templates de scénarios Shabbat prédéfinis
- [ ] Support des groupes d'appareils
- [ ] Historique des actions exécutées
- [ ] Mode sombre
- [ ] Authentification utilisateur

## 👨‍💻 Auteur

**Greg u.** - Dashboard Tuya personnalisé avec support Shabbat

## 📄 License

MIT License - Libre d'utilisation et modification

---

**Shabbat Shalom! 🕯️✨**
