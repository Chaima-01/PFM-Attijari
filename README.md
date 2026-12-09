# PFM — Attijari Bank

Application de gestion de finances personnelles (PFM) : comptes, opérations, budgets,
objectifs d'épargne, défis, score financier et assistant IA. Interface en français et en
anglais, en mode clair ou sombre.

- Site en ligne : https://pfm-attijari.vercel.app
- Architecture détaillée : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Déploiement Supabase + Vercel : [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md)

## Arborescence

```
Projet-Stage/
├── .github/workflows/ci.yml        # CI : build Expo web, tests IA (pytest), build Maven
│
├── PFM-Attijari/                   # Application mobile et web (Expo / React Native)
│   ├── App.js                      # Point d'entrée : thème, langue, navigation
│   ├── src/
│   │   ├── navigation/             # Onglets (Accueil, Analyses, Opérations, Budget, Profil) + écrans
│   │   ├── screens/                # Un fichier par écran (Home, Dashboard, Transactions, Budget,
│   │   │                           #   Profile, AI, Chat, Gamification)
│   │   ├── components/             # Composants réutilisables (graphiques, fenêtre d'ajout, icônes…)
│   │   ├── services/api.js         # Appels à l'API REST /api/*
│   │   ├── hooks/                  # Hooks React (useReglages : langue et apparence)
│   │   ├── i18n/                   # Traductions (français = texte source, en.js = anglais)
│   │   ├── constants/              # Thème clair/sombre, catégories, profil de démo
│   │   ├── utils/                  # Formatage (montants, dates), alertes web
│   │   └── settings.js             # Réglages enregistrés (langue, apparence)
│   ├── assets/                     # Icônes et écran de démarrage
│   ├── Dockerfile, nginx.conf      # Image Docker (build web servi par nginx)
│   └── app.json, package.json
│
├── pfm-backend/                    # API REST principale (Spring Boot, Java 21) — version Docker
│   └── src/main/java/com/attijari/pfm_backend/
│       ├── config/                 # CORS, données de démo (DataLoader)
│       ├── controller/             # Endpoints /api/transactions, /api/budgets, /api/ai…
│       ├── model/                  # Entités JPA (Transaction, Budget, Objectif, Defi, Badge…)
│       ├── repository/             # Spring Data JPA
│       └── service/                # Logique métier + appels au service IA
│
├── pfm-ai/                         # Microservice IA (FastAPI, scikit-learn, Groq)
│   ├── app/
│   │   ├── main.py                 # Point d'entrée FastAPI
│   │   ├── api/                    # Routes : categorisation, prevision, score, recommandations, chat
│   │   ├── services/               # Logique ML : catégorisation, prévision de solde, score
│   │   └── data/dataset.py         # Jeu de données synthétique pour entraîner le modèle
│   ├── models/category_model.pkl   # Modèle de catégorisation entraîné (TF-IDF + régression logistique)
│   ├── tests/                      # Tests pytest des routes et du score
│   └── Dockerfile, requirements.txt
│
├── server/  +  api/index.py        # API Python déployée sur Vercel (mêmes routes /api/* que Spring)
├── infra/supabase/                 # schema.sql (tables + démo), migration et import des 10 000 clients
├── data-analysis/                  # Génération, nettoyage et analyse des données clients
├── docs/                           # Architecture, déploiement, présentation du projet
│
├── docker-compose.yml              # PostgreSQL + pfm-ai + pfm-backend + frontend
├── vercel.json, requirements.txt   # Déploiement Vercel (frontend + API Python)
└── .env.example                    # Variables à copier dans .env
```

## Lancer avec Docker

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
cp .env.example .env      # choisir un DB_PASSWORD (et GROQ_API_KEY si besoin)
docker compose up -d --build
```

- Application web : http://localhost:3000
- API backend : http://localhost:8080/api

Commandes utiles : `docker compose logs -f backend`, `docker compose ps`,
`docker compose down` (garde les données), `docker compose down -v` (supprime la base).

## Lancer en développement (sans Docker)

1. **PostgreSQL** avec une base `pfm_attijari`, puis copier `pfm-backend/.env.example` en `pfm-backend/.env`.
2. **Service IA** : `cd pfm-ai && pip install -r requirements.txt && uvicorn app.main:app --port 9000`
3. **Backend** (JDK 21) : `cd pfm-backend && ./mvnw spring-boot:run`
4. **Frontend** : `cd PFM-Attijari && npm install && npx expo start`

## Tests

```bash
cd pfm-ai && pytest                 # service IA
cd pfm-backend && ./mvnw verify     # backend (base PostgreSQL nécessaire)
cd PFM-Attijari && npx expo export --platform web   # build de l'application
```

La CI GitHub ([.github/workflows/ci.yml](.github/workflows/ci.yml)) lance ces trois vérifications
à chaque push.
