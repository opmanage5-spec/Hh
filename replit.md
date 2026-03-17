# BlockVerse - Plateforme de Jeux en Ligne

## Architecture

**BlockVerse** est une plateforme de jeux en ligne similaire à Roblox, permettant aux utilisateurs de créer, partager et jouer à des jeux 3D générés par les utilisateurs.

## Structure du Projet

```
/
├── client/                 # Frontend React + Vite (port 5000)
│   ├── src/
│   │   ├── components/    # Composants réutilisables (Navbar, GameCard)
│   │   ├── context/       # AuthContext (authentification globale)
│   │   ├── pages/         # Pages de l'application
│   │   │   ├── Home.jsx       # Accueil avec jeux vedette
│   │   │   ├── Games.jsx      # Catalogue de jeux
│   │   │   ├── Studio.jsx     # Éditeur de jeux 3D
│   │   │   ├── GamePlay.jsx   # Moteur de jeu WebGL
│   │   │   ├── Avatar.jsx     # Personnalisation d'avatar
│   │   │   ├── Shop.jsx       # Boutique virtuelle
│   │   │   ├── Friends.jsx    # Système d'amis
│   │   │   ├── Profile.jsx    # Profil utilisateur
│   │   │   ├── Leaderboard.jsx # Classements
│   │   │   ├── Login.jsx      # Connexion
│   │   │   └── Register.jsx   # Inscription
│   │   └── three/         # (Three.js intégré dans Studio/GamePlay)
│   └── package.json
│
├── server/                 # Backend Node.js + Express (port 3001)
│   ├── db/
│   │   ├── schema.sql     # Schéma PostgreSQL complet
│   │   └── index.js       # Pool de connexions pg
│   ├── middleware/
│   │   └── auth.js        # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js        # /api/auth - Login, Register, Me
│   │   ├── games.js       # /api/games - CRUD + likes + plays
│   │   ├── users.js       # /api/users - Profils
│   │   ├── friends.js     # /api/friends - Système d'amis
│   │   ├── shop.js        # /api/shop - Boutique virtuelle
│   │   └── leaderboard.js # /api/leaderboard - Classements
│   ├── websocket/
│   │   └── index.js       # WebSocket server pour multijoueur
│   └── index.js           # Point d'entrée Express + HTTP server
│
└── package.json            # Scripts racine avec concurrently
```

## Technologies

- **Frontend**: React 18, Vite, Tailwind CSS, Three.js, @react-three/fiber, @react-three/drei, Framer Motion
- **Backend**: Node.js, Express, WebSocket (ws), JWT, bcryptjs
- **Base de données**: PostgreSQL (Replit built-in)
- **Moteur 3D**: Three.js via @react-three/fiber
- **Styles**: Tailwind CSS avec thème personnalisé sombre bleu cyan

## Fonctionnalités

1. **Authentification**: Inscription/connexion sécurisée avec JWT
2. **Studio 3D**: Éditeur de jeux avec objets 3D, scripts Lua-like, propriétés physiques
3. **Moteur de jeu**: Rendu 3D temps réel, physique (gravité, sauts), contrôles FPS
4. **Multijoueur**: WebSocket pour chat en temps réel et synchronisation des joueurs
5. **Économie virtuelle**: BlockCoins, boutique d'articles, transactions sécurisées
6. **Avatar**: Personnalisation complète (peau, coiffure, tenue, accessoires)
7. **Social**: Système d'amis, profils, classements, succès
8. **Sécurité**: Rate limiting, helmet, filtrage des messages

## Commandes

```bash
# Démarrer le projet complet
npm run dev

# Frontend seul
cd client && npm run dev

# Serveur seul  
node server/index.js
```

## Variables d'Environnement

- `DATABASE_URL`: Connexion PostgreSQL (fourni par Replit)
- `PORT`: Port du serveur (défaut: 3001)
- `JWT_SECRET`: Clé secrète JWT (optionnel, défaut inclus)

## Ports

- Frontend: 5000 (Vite)
- Backend API + WebSocket: 3001 (Express)
