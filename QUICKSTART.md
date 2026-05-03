# 🚀 GUIDE DE DÉMARRAGE RAPIDE

## Structure du projet

```
tuya-shabbat-dashboard/
├── server.js              # Backend Node.js/Express avec API Tuya
├── package.json           # Dépendances NPM
├── .env.example           # Template des variables d'environnement
├── .gitignore            # Fichiers à ignorer par Git
├── README.md             # Documentation complète
└── public/
    ├── index.html        # Interface frontend (2 onglets)
    └── app.js            # Logique JavaScript frontend
```

## Installation en 3 minutes

### 1️⃣ Installer les dépendances
```bash
npm install
```

### 2️⃣ Configurer vos credentials
Créez un fichier `.env` avec vos informations Tuya :

```env
TUYA_ACCESS_ID=abc123xyz
TUYA_ACCESS_SECRET=def456uvw
TUYA_UID=12345678
TUYA_REGION=eu

PORT=3000
SHABBAT_CITY=Jerusalem
SHABBAT_COUNTRY=IL
CANDLE_LIGHTING_OFFSET=18
HAVDALAH_OFFSET=42
```

### 3️⃣ Lancer le serveur
```bash
npm start
```

Puis ouvrez : **http://localhost:3000**

## 📋 Où trouver vos credentials Tuya ?

1. **Connectez-vous** sur https://iot.tuya.com/
2. Menu **Cloud** → **Development**
3. Sélectionnez votre projet (ou créez-en un "Smart Home")
4. Dans l'onglet **Overview** :
   - Copiez **Access ID**
   - Cliquez "Show" pour copier **Access Secret**
5. Pour le **UID** :
   - Allez dans **Cloud** → **API Explorer**
   - Endpoint : `GET /v1.0/users`
   - Copiez votre `uid` dans la réponse

## 🎯 Régions disponibles

- `us` : États-Unis (openapi.tuyaus.com)
- `eu` : Europe (openapi.tuyaeu.com)
- `cn` : Chine (openapi.tuyacn.com)
- `in` : Inde (openapi.tuyain.com)

**Important** : utilisez la même région que lors de la création de votre compte Tuya IoT.

## 🕯️ Comment programmer pour Shabbat ?

### Exemple concret : Programmer les lumières

**Vendredi soir - Allumage**
1. Onglet "Programmation Shabbat"
2. Nouvelle tâche :
   - Nom : "Lumières salon vendredi soir"
   - Appareil : "Lampe salon"
   - Action : ON
   - Heure : Vendredi 17:30 (2h avant Shabbat)

**Samedi soir - Extinction**
1. Nouvelle tâche :
   - Nom : "Extinction salon après Havdalah"
   - Appareil : "Lampe salon"
   - Action : OFF
   - Heure : Samedi 21:00 (2h après Havdalah)

Les horaires Shabbat s'affichent automatiquement en haut !

## 🔧 API Endpoints Backend

### Devices
```
GET  /api/devices                    # Liste tous les appareils
GET  /api/devices/:id/status         # Statut d'un appareil
POST /api/devices/:id/commands       # Envoyer une commande
```

### Shabbat
```
GET  /api/shabbat-times              # Horaires Shabbat (Hebcal API)
```

### Tasks
```
GET    /api/scheduled-tasks          # Liste des tâches
POST   /api/scheduled-tasks          # Créer une tâche
DELETE /api/scheduled-tasks/:id      # Supprimer une tâche
```

## 🎨 Fonctionnalités de l'interface

### Onglet 1 : Contrôle Manuel
- Cards pour chaque appareil avec statut en temps réel
- Switch On/Off avec animations
- Slider de luminosité (pour appareils compatibles)
- Indicateur en ligne/hors ligne
- Bouton actualiser

### Onglet 2 : Programmation Shabbat
- **Section horaires** : Allumage bougies + Havdalah (auto via Hebcal)
- **Formulaire** : Créer actions simples ou scénarios
- **Liste tâches** : Toutes les programmations avec statuts

## 🐛 Résolution de problèmes

| Problème | Solution |
|----------|----------|
| Erreur "Failed to fetch devices" | Vérifiez Access ID/Secret et région |
| Appareils non chargés | Assurez-vous que des devices sont liés à votre UID |
| Tâches disparues après redémarrage | Normal (stockage mémoire), implémentez DB pour persistance |
| Commande non exécutée | Vérifiez que l'appareil est en ligne |

## 📦 Dépendances utilisées

```json
{
  "express": "Serveur web",
  "cors": "Autoriser requêtes cross-origin",
  "dotenv": "Variables d'environnement",
  "axios": "Requêtes HTTP",
  "crypto": "Signatures HMAC-SHA256",
  "node-cron": "Planification de tâches"
}
```

## 🚀 Prochaines étapes

Une fois le projet fonctionnel :
- [ ] Testez avec 1-2 appareils
- [ ] Programmez votre premier Shabbat
- [ ] Ajoutez une base de données pour la persistance
- [ ] Déployez sur un VPS ou Raspberry Pi pour fonctionnement 24/7

---

**Besoin d'aide ?** Consultez le README.md complet ou vérifiez les logs du serveur dans la console.

Shabbat Shalom! 🕯️
