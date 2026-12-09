# Architecture

L'application existe en deux déploiements qui exposent les **mêmes routes `/api/*`** :
le frontend ne change pas d'un déploiement à l'autre.

## 1. En ligne : Vercel + Supabase

```
navigateur ──► Vercel
                ├─ /*       → PFM-Attijari/dist   (build web Expo)
                └─ /api/*   → api/index.py → server/app.py (FastAPI)
                                 ├──► Supabase PostgreSQL   (server/db.py)
                                 └──► code IA de pfm-ai/app (importé directement)
```

- `server/app.py` réutilise `pfm-ai/app/services` (catégorisation, prévision, score) et
  `pfm-ai/app/api` (chat et recommandations via Groq) sans lancer un second serveur.
- La base est créée une fois avec `infra/supabase/schema.sql`, puis
  `infra/supabase/import_clients.py` ajoute les 10 000 clients du dataset.
- **Connexion** : `POST /api/auth/register` crée un compte (prénom, nom, e-mail unique, mot de passe
  de 8 caractères minimum) ; `POST /api/auth/login` (identifiant client ou e-mail + mot de passe) renvoie un
  jeton signé, envoyé ensuite dans l'en-tête `Authorization: Bearer …`. Toutes les routes de
  données lisent le client dans ce jeton et filtrent sur la colonne `client_id`.
- Le backend Spring Boot (Docker) n'a pas de connexion : l'application le détecte
  (`/api/auth/me` → 404) et s'ouvre directement sur le client démo.

## 2. Local : Docker Compose

```
navigateur ──► frontend (nginx :80 → hôte :3000)
                 └─ /api/* ──► pfm-backend (Spring Boot :8080)
                                 ├──► postgres (:5432, volume postgres-data)
                                 └──► pfm-ai (FastAPI :9000)
```

- `pfm-backend` insère les données de démo au premier démarrage (`config/DataLoader.java`).
- PostgreSQL et le service IA ne sont pas exposés sur la machine hôte.

## Frontend (PFM-Attijari/src)

| Dossier | Rôle |
|---|---|
| `navigation/AppNavigator.js` | 5 onglets (Accueil, Analyses, Opérations, Budget, Profil) et écrans ouverts par-dessus (IA, Chat, Défis). Les URL web (`/budget`, `/profil`…) ouvrent le bon écran. |
| `screens/` | Un écran par fichier. Chaque écran charge ses données via `services/api.js`. |
| `components/` | `DashboardCharts` (graphiques en barres), `AddTransactionModal`, `CategoryIcon`, `ErrorState`, `Icon`. |
| `settings.js` + `hooks/useReglages.js` | Langue et apparence enregistrées dans le navigateur. Un changement redessine toute l'interface en gardant l'écran courant. |
| `i18n/` | `t('texte français')` renvoie la traduction de `en.js` quand l'anglais est choisi. |
| `constants/theme.js` | Palettes claire et sombre. `themed(StyleSheet.create(...))` dérive automatiquement la version sombre d'une feuille de styles. |
| `utils/format.js` | Montants en dinars (3 décimales) et dates, au format de la langue choisie. |

## Service IA (pfm-ai/app)

| Route | Fichier | Rôle |
|---|---|---|
| `POST /predict/category` (+ `/batch`) | `api/categorisation.py` | Catégorie d'une opération à partir de son libellé |
| `POST /predict/solde` | `api/prevision.py` | Prévision du solde à 7, 15 et 30 jours |
| `POST /score` | `api/score.py` | Score financier sur 100 (5 critères) et conseils |
| `POST /recommandations` | `api/recommandations.py` | Recommandations personnalisées (Groq, avec repli sans clé) |
| `POST /chat` | `api/chat.py` | Assistant financier conversationnel (Groq) |

Le modèle de catégorisation (`models/category_model.pkl`) est entraîné par
`services/categorisation.py:train_model()` sur le jeu synthétique de `data/dataset.py`.
