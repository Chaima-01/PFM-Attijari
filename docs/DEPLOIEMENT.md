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
| `api/index.py` | point d'entrée de la fonction Vercel |
| `server/app.py`, `server/db.py` | l'API (routes, calculs, accès à PostgreSQL) |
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

5. **Deploy**. À la fin, Vercel donne l'adresse du site, par exemple `https://pfm-attijari.vercel.app`.

## Étape 3 : vérifier

- `https://<votre-site>.vercel.app/api/health` doit répondre `{"status":"healthy"}`.
  Sinon, ouvrir **Deployments → (le déploiement) → Logs** dans Vercel : la cause la plus
  fréquente est une `DATABASE_URL` incorrecte (mot de passe, `?sslmode=require` manquant).
- `https://<votre-site>.vercel.app/api/transactions` doit renvoyer les 10 transactions.
- Ouvrir le site : l'accueil, le budget, la gamification et l'écran IA doivent s'afficher.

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
