# Déploiement sur Supabase + Vercel

```
navigateur ──► Vercel
                 ├─ /        → frontend statique (Expo web, PFM-Attijari/)
                 └─ /api/*   → fonction Python FastAPI (api/index.py → server/app.py)
                                   └──► Supabase (PostgreSQL)
```

- **Supabase** héberge la base PostgreSQL.
- **Vercel** héberge le frontend et l'API Python. Cette API remplace le backend Spring Boot
  (Vercel n'exécute pas Java) avec les mêmes routes `/api/*` et le même JSON, et elle
  appelle directement le code IA de `pfm-ai/`.
- Le développement local avec Docker Compose (Spring Boot + PostgreSQL) ne change pas.

## Fichiers concernés

| Fichier | Rôle |
|---|---|
| `infra/supabase/schema.sql` | crée les tables et insère les données de démo (à lancer une fois dans Supabase) |
| `server/migration_clients.sql` | ajoute la table `clients` et rattache chaque donnée à un client (appliquée aussi automatiquement par l'API si la table manque) |
| `infra/supabase/import_clients.py` | importe les 10 000 clients et leurs opérations depuis `data-analysis/` |
| `api/index.py` | point d'entrée de la fonction Vercel |
| `server/app.py`, `server/db.py` | l'API (routes, calculs, accès à PostgreSQL, données filtrées par client) |
| `server/auth.py` | mots de passe hachés (PBKDF2) et jetons de session signés (HMAC) |
| `requirements.txt` | dépendances Python de la fonction Vercel (versions figées) |
| `vercel.json`, `.vercelignore` | construction du frontend, routage `/api/*`, fichiers exclus |

## Étape 1 : Supabase (la base de données)

1. Créer un compte sur [supabase.com](https://supabase.com), puis **New project**.
   Choisir un mot de passe de base de données (le noter) et une région proche (par exemple Europe).
2. Menu **SQL Editor** → **New query** → coller tout le contenu de `infra/supabase/schema.sql` → **Run**.
   Vérifier dans **Table Editor** que les 6 tables existent, avec 10 transactions.
3. Récupérer l'adresse de connexion : bouton **Connect** en haut de la page →
   onglet **Connection string** → section **Transaction pooler** (port **6543**).
   Elle ressemble à :
   ```
   postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
   ```
   Remplacer `[YOUR-PASSWORD]` par le mot de passe, et ajouter `?sslmode=require` à la fin.
   C'est la valeur de `DATABASE_URL`.

> Pourquoi le *transaction pooler* ? Une fonction serverless ouvre de nouvelles connexions
> à chaque réveil ; le pooler les mutualise. Le code désactive les requêtes préparées,
> que ce mode ne supporte pas.

## Étape 1 bis : importer les clients du dataset (connexion)

Le site demande une connexion : chaque client ne voit que ses propres opérations, budgets,
objectifs et défis. Les comptes viennent du dataset `data-analysis/clients_propres.csv`
(10 000 clients) et leurs opérations de `transactions_propres.csv`.

1. Dans Supabase, bouton **Connect** → **Session pooler** (port **5432**) : copier l'adresse
   et remplacer `[YOUR-PASSWORD]` par le mot de passe de la base.
2. Depuis la racine du dépôt, dans PowerShell (remplacer l'adresse) :
   ```powershell
   $env:DATABASE_URL = "postgresql://postgres.xxxx:MOT-DE-PASSE@aws-0-....pooler.supabase.com:5432/postgres?sslmode=require"
   .venv\Scripts\python.exe infra\supabase\import_clients.py
   ```
   Le script applique `server/migration_clients.sql`, importe les clients et leurs opérations
   (quelques secondes), puis donne à chaque compte le mot de passe de démonstration
   **Attijari2026**. Il peut être relancé sans créer de doublons.
   Sans cet import, l'API crée elle-même la table `clients` au premier appel : seuls le
   compte démo `C00000` et les nouvelles inscriptions fonctionnent alors.
3. Comptes pour tester : `C04254` (Youssef Gharbi, 58 opérations) ou `C00000` (client démo
   avec budgets, objectifs et défis), mot de passe `Attijari2026`. La connexion accepte aussi
   l'e-mail du client.
4. Un nouveau client peut aussi **créer un compte** depuis l'écran de connexion : il reçoit
   l'identifiant suivant (par ex. `C10059`) et démarre sans opération.

> Les lignes du dataset sans date (1 576 sur 77 461) ne sont pas importées : elles ne
> peuvent être rangées dans aucun mois.

## Étape 2 : Vercel (frontend + API)

1. Pousser le projet sur GitHub (`git push`).
2. Créer un compte sur [vercel.com](https://vercel.com) avec GitHub, puis **Add New → Project**
   et importer le dépôt `PFM-Attijari`.
3. Laisser **Root Directory** à la racine du dépôt : `vercel.json` fournit les commandes
   d'installation et de construction.
4. Dans **Environment Variables**, ajouter :

   | Nom | Valeur |
   |---|---|
   | `DATABASE_URL` | l'adresse Supabase de l'étape 1 |
   | `GROQ_API_KEY` | facultatif : clé Groq pour le chat IA (sans elle, réponses à base de règles) |
   | `AUTH_SECRET` | facultatif : clé de signature des jetons de connexion (longue chaîne aléatoire). Sans elle, la clé est dérivée de `DATABASE_URL` |

5. **Deploy**. À la fin, Vercel donne l'adresse du site, par exemple `https://pfm-attijari.vercel.app`.

## Étape 3 : vérifier

- `https://<votre-site>.vercel.app/api/health` doit répondre `{"status":"healthy"}`.
  Sinon, ouvrir **Deployments → (le déploiement) → Logs** dans Vercel : la cause la plus
  fréquente est une `DATABASE_URL` incorrecte (mot de passe, `?sslmode=require` manquant).
- `https://<votre-site>.vercel.app/api/transactions` doit répondre **401** (connexion requise).
- Ouvrir le site : l'écran de connexion s'affiche ; avec `C04254` / `Attijari2026`, l'accueil,
  le budget, la gamification et l'écran IA affichent les données de ce client.

À chaque `git push`, Vercel redéploie automatiquement.

## Tester l'API Python en local

```powershell
py -3.12 -m venv .venv
.venv\Scripts\pip install -r requirements.txt uvicorn
$env:DATABASE_URL = "postgresql://postgres:<mot-de-passe>@localhost:5432/pfm_attijari"
.venv\Scripts\python -m uvicorn api.index:app --port 8000
```

Puis ouvrir http://localhost:8000/api/transactions (il faut une base PostgreSQL accessible
sur le port indiqué).

## À savoir

- **Pas d'authentification** : avec le lien, n'importe qui peut lire et modifier les données.
  Acceptable pour une démo avec des données fictives ; pour aller plus loin, ajouter
  Supabase Auth.
- **API REST de Supabase verrouillée** : `schema.sql` active RLS sur toutes les tables, ce qui
  bloque l'API publique de Supabase (clé `anon`). Seule l'API `/api` du projet accède aux données.
- **Démarrage à froid** : après une période sans visite, le premier appel prend quelques
  secondes (chargement de scikit-learn et pandas).
- **Taille de la fonction** : les dépendances Python font environ 350 Mo, sous la limite de
  500 Mo des fonctions Python de Vercel. Ne pas ajouter de grosse bibliothèque sans vérifier.
- **Modèle de catégorisation** : `pfm-ai/models/category_model.pkl` est versionné dans Git et
  entraîné avec scikit-learn 1.9.1 (figé dans `requirements.txt`). Si cette version change,
  réentraîner le modèle et le recommiter.
