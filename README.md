# PFM — Attijari Bank

Application de gestion de finances personnelles :

| Dossier | Rôle | Techno |
|---|---|---|
| `PFM-Attijari/` | Application mobile / web | Expo (React Native) |
| `pfm-backend/` | API REST `/api/*` | Spring Boot, Java 21, PostgreSQL |
| `pfm-ai/` | Catégorisation, score, prévision, chat | FastAPI, scikit-learn, Groq |

## Déploiement avec Docker Compose

Prérequis : [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine + plugin Compose).

```bash
cp .env.example .env      # puis choisir un DB_PASSWORD (et GROQ_API_KEY si besoin)
docker compose up -d --build
```

- Application web : http://localhost:3000
- API backend : http://localhost:8080/api

Architecture des conteneurs :

```
navigateur ──► frontend (nginx :80 → hôte :3000)
                 └─ /api/* ──► backend (Spring :8080)
                                 ├──► postgres (:5432, volume postgres-data)
                                 └──► ai (FastAPI :9000)
```

La base PostgreSQL et le service IA ne sont pas exposés sur la machine hôte.
Les données de démonstration sont insérées au premier démarrage (`DataLoader`).

Commandes utiles :

```bash
docker compose logs -f backend     # suivre les logs
docker compose ps                  # état des services
docker compose down                # arrêter (les données sont conservées)
docker compose down -v             # arrêter ET supprimer la base
```

## Déploiement en ligne (Supabase + Vercel)

Voir [DEPLOIEMENT.md](DEPLOIEMENT.md) : la base va sur Supabase, le frontend et une API
Python (`server/`, mêmes routes `/api/*` que Spring Boot) vont sur Vercel.

## Lancement en développement (sans Docker)

1. **PostgreSQL** avec une base `pfm_attijari` (`createdb -U postgres pfm_attijari`), puis copier `pfm-backend/.env.example` en `pfm-backend/.env`.
2. **Service IA** : `cd pfm-ai && pip install -r requirements.txt && uvicorn main:app --port 9000`
3. **Backend** (JDK 21+, vérifier avec `java -version`) : `cd pfm-backend && ./mvnw spring-boot:run`
   (sous l'invite de commandes Windows : `mvnw spring-boot:run`)
4. **Frontend** : `cd PFM-Attijari && npm install && npx expo start`
