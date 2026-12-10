# Détails : intelligence artificielle et analyse des données

Ce document explique simplement les modèles d'IA utilisés par PFM Attijari, la façon dont
les données ont été nettoyées et analysées, et les principales requêtes (code et SQL).

---

## 1. L'IA de l'application

L'application a **cinq fonctions « intelligentes »**, dont **trois vrais modèles d'IA**.

| Fonction | Type | Fichier |
|---|---|---|
| Deviner la catégorie d'une opération | Modèle de machine learning (scikit-learn) | `pfm-ai/app/services/categorisation.py` |
| Détecter les dépenses inhabituelles | Modèle de machine learning : Isolation Forest (scikit-learn) | `pfm-ai/app/services/anomalies.py` |
| Assistant (chat) et conseils | Grand modèle de langage (LLM) : Llama 3.3 70B via Groq | `pfm-ai/app/api/chat.py`, `recommandations.py` |
| Score financier sur 100 | Règles (pas d'IA) | `pfm-ai/app/services/score.py` |
| Prévision du solde à 30 jours | Moyennes (pas d'IA) | `pfm-ai/app/services/prevision.py` |

### 1.1 Catégorisation automatique (machine learning)

**Ce que ça fait :** on écrit « Courses Carrefour », le modèle répond « Alimentation » avec un
pourcentage de confiance et les 3 catégories les plus probables.

**Comment ça marche, simplement :**

1. **TF-IDF** transforme le texte en nombres. Il découpe la description en petits morceaux de
   lettres (« cou », « our », « car »…) et donne à chacun un poids : un morceau rare et
   caractéristique compte plus qu'un morceau présent partout.
2. **La régression logistique** apprend quels morceaux vont avec quelle catégorie. Pour une
   nouvelle description, elle calcule une probabilité par catégorie et garde la plus élevée.

**Entraînement :** 3 000 descriptions d'exemple générées par `pfm-ai/app/data/dataset.py`
(80 % pour apprendre, 20 % pour tester). Le modèle entraîné est enregistré dans
`pfm-ai/models/category_model.pkl` et chargé une seule fois par l'API.

```python
pipeline = Pipeline([
    ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 2), max_features=5000)),
    ("clf",   LogisticRegression(C=10, max_iter=1000)),
])
pipeline.fit(X_train, y_train)
```

Pour le réentraîner : `cd pfm-ai && python -m app.services.categorisation`.

### 1.2 Dépenses inhabituelles (Isolation Forest)

**Ce que ça fait :** l'écran IA affiche les dépenses qui sortent des habitudes du client, par
exemple « Clinique Pasteur −385 DT : 19,9× votre dépense habituelle (19 DT) ». Utile pour
repérer une fraude possible ou un achat exceptionnel.

**Comment ça marche, simplement :** un **Isolation Forest** construit 100 arbres qui coupent les
données au hasard. Une dépense normale ressemble à beaucoup d'autres : il faut beaucoup de
coupures pour l'isoler. Une dépense rare est isolée en très peu de coupures : elle est
« anormale ». Le modèle n'a pas besoin d'exemples de fraude étiquetés (apprentissage non supervisé).

**Ce que le modèle regarde pour chaque dépense (3 caractéristiques) :**

1. le montant (en logarithme) ;
2. l'écart au montant habituel **du client** dans cette catégorie (rapport à sa médiane ;
   s'il a moins de 3 dépenses dans la catégorie, on prend la médiane de tous les clients) ;
3. l'écart à la catégorie **chez tous les clients** (score z).

**Entraînement :** sur les 72 769 dépenses nettoyées du dataset (`data-analysis/transactions_propres.csv`).
Les 5 % de dépenses les plus atypiques sont considérées comme anormales (`contamination=0.05`) ;
l'application ne garde que celles **au moins 1,5 fois** plus élevées que l'habitude.
Résultat : 805 dépenses signalées chez 649 clients ; une dépense signalée vaut en médiane
6,6 fois l'habitude du client. Temps de calcul : environ 0,02 s par client.

```python
modele = IsolationForest(n_estimators=100, contamination=0.05, random_state=42).fit(X)
```

Pour le réentraîner : `cd pfm-ai && python -m app.services.anomalies` (crée `models/anomaly_model.pkl`).
Route : `GET /api/ai/anomalies` (client connecté). Tests : `pfm-ai/tests/test_anomalies.py`.

### 1.3 Assistant financier et conseils (LLM)

**Modèle :** **Llama 3.3 70B** (`llama-3.3-70b-versatile`), un grand modèle de langage open
source de Meta, appelé à travers le service **Groq**.

**Comment ça marche :** avant chaque question, le code envoie au modèle un message caché
(« prompt système ») qui contient les chiffres du client connecté pour le mois : dépenses,
revenus, dépenses par catégorie, nombre de budgets et d'objectifs. Le modèle répond donc avec
les vrais chiffres du client. Les 6 derniers messages de la conversation sont aussi envoyés
pour qu'il garde le fil.

```python
completion = client.chat.completions.create(
    model="llama-3.3-70b-versatile",
    messages=[{"role": "system", "content": system_prompt}, *historique, question],
    temperature=0.7, max_tokens=500,
)
```

**Sans clé `GROQ_API_KEY`**, il n'y a pas de modèle : l'assistant répond avec des phrases
prêtes à l'emploi choisies selon des mots-clés (`rule_based_response`).

### 1.4 Score financier sur 100 (règles)

Le score additionne 5 critères :

| Critère | Points max | Règle |
|---|---|---|
| Taux de dépense (dépenses ÷ revenus) | 30 | < 50 % → 30, < 70 % → 22, < 85 % → 14, sinon 5 |
| Respect des budgets | 25 | part des budgets non dépassés × 25 |
| Progression de l'épargne | 20 | progression moyenne des objectifs × 20 |
| Défis complétés | 15 | 5 défis ou plus → 15, 3 → 10, 1 → 5 |
| Régularité (jours de suite dans le budget) | 10 | 7 jours ou plus → 10, 3 → 6, 1 → 3 |

Niveaux : Excellent (≥ 85), Très bien (≥ 70), Bien (≥ 50), À améliorer (≥ 30), Critique.
Les conseils affichés sous le score sont des phrases fixes, proposées quand un critère est
en dessous de 60 % de son maximum.

### 1.5 Prévision du solde (moyennes)

La prévision calcule le revenu moyen et la dépense moyenne **par jour** sur l'historique du
client, puis prolonge cette tendance sur 30 jours (points à 7, 15 et 30 jours).

> **Limite à connaître :** le code ajoute un petit bruit aléatoire (`np.random.normal`), donc
> la prévision change légèrement à chaque actualisation. C'est une **projection à partir de
> moyennes**, pas un modèle de prédiction.

---

## 2. L'analyse des données (`data-analysis/`)

### 2.1 Les données

`generer_donnees.py` crée un jeu de données **fictif** et **volontairement sale** :

| Fichier | Lignes | Contenu |
|---|---|---|
| `clients_bruts.csv` | 10 275 | 10 000 clients + doublons |
| `transactions_brutes.csv` | 83 500 | opérations de janvier à juin 2026 |

### 2.2 Le nettoyage (`nettoyage.py` / `nettoyage.ipynb`)

Chaque décision est notée dans `journal_nettoyage.md`. Les lignes écartées ne sont pas
perdues : elles vont dans `rejets_clients.csv` et `rejets_transactions.csv` avec leur motif.

| Étape | Exemple |
|---|---|
| Valeurs manquantes | « N/A », « null », « - », « ? », vide → vraie valeur manquante |
| Doublons | doublons exacts supprimés ; même personne sous deux identifiants (e-mail + date de naissance) fusionnée |
| Harmonisation du texte | 37 écritures de villes → 9, 41 catégories → 9, 11 valeurs de sexe → 2 |
| Formats | dates en plusieurs formats, téléphone → `+216XXXXXXXX`, revenu « 2,5k DT » → nombre, montants en EUR × 3,4 → TND |
| Cohérence | âge recalculé depuis la date de naissance ; inscription avant la naissance → supprimée ; catégorie corrigée d'après le commerçant |
| Valeurs aberrantes | méthode de l'écart interquartile (IQR), catégorie par catégorie |
| Jointure | opérations d'un client inconnu rejetées |

**Valeurs aberrantes (IQR)** : un montant est rejeté s'il dépasse `Q3 + 3 × IQR` de sa catégorie
(3 au lieu de 1,5 pour ne retirer que les valeurs vraiment extrêmes).

```python
abs_montant = t["amount"].abs()
q1 = abs_montant.groupby(groupe).transform(lambda s: s.quantile(0.25))
q3 = abs_montant.groupby(groupe).transform(lambda s: s.quantile(0.75))
seuil = q3 + 3 * (q3 - q1)
```

**Résultat :**

| Table | Lignes brutes | Lignes propres | Rejetées | Doublons supprimés |
|---|---|---|---|---|
| clients | 10 275 | 10 002 | 89 | 184 |
| transactions | 83 500 | 77 461 | 2 858 | 3 181 |

### 2.3 L'analyse (`analyse.py` / `analyse.ipynb`)

Cinq questions, 13 graphiques dans `figures/` :

1. **Qui sont les clients ?** (âge, ville, revenu)
2. **Où va l'argent ?** (catégories, commerçants, évolution par mois)
3. **Comment paient-ils ?**
4. **Sont-ils tous aussi actifs ?** (concentration des dépenses)
5. **Quels segments ?** (méthode RFM)

**Segmentation RFM** : chaque client reçoit une note de 1 à 5 (quintiles) sur trois critères.

- **R**écence : jours depuis la dernière dépense (au 1er juillet 2026) ;
- **F**réquence : nombre de dépenses ;
- **M**ontant : total dépensé.

```python
rfm = depenses.groupby("client_id").agg(
    recence=("date", lambda d: (REF - d.max()).days),
    frequence=("depense", "count"),
    montant=("depense", "sum"))
```

Puis les notes donnent des segments : Champions, Fidèles à relancer, Occasionnels récents,
Endormis, Intermédiaires.

**Principales conclusions :**

1. Trois catégories font **70 % des dépenses** : Shopping (28 %), Alimentation (24 %), Santé (18 %).
2. Les dépenses sont **très concentrées** : 20 % des clients font 64 % des dépenses.
3. Les **Champions** (24 % des clients) font 60 % des dépenses ; les **Endormis** (25 %) sont la
   cible d'une campagne de réactivation.
4. Les comptes **Premium** gagnent trois fois plus mais dépensent autant : fort potentiel d'épargne.
5. Avec des dépenses aussi concentrées, la moyenne trompe : on compare des **médianes**.

> **Limite :** les données sont fictives. Les absences de différence (âge, sexe, saison)
> viennent du générateur, qui tire les montants au hasard.

### 2.4 Chargement dans PostgreSQL (`charger_propres_postgres.sql`)

Tables typées avec clés et contrôles, par exemple :

```sql
CREATE TABLE clients (
    client_id      VARCHAR(6) PRIMARY KEY,
    age            SMALLINT CHECK (age BETWEEN 18 AND 100),
    revenu_mensuel NUMERIC(12, 3) CHECK (revenu_mensuel BETWEEN 100 AND 100000),
    ...
);
```

---

## 3. Les requêtes de la connexion multi-clients

Les 10 000 clients du dataset sont importés dans Supabase par
`infra/supabase/import_clients.py` (avec `COPY` : environ 3 secondes). Chaque table a une
colonne `client_id`.

**Chaque client ne voit que ses données** (`server/db.py`) :

```sql
SELECT ... FROM transactions WHERE client_id = %s AND date LIKE %s ORDER BY id
```

**Connexion par identifiant ou e-mail**, sans tenir compte des majuscules :

```sql
SELECT ... FROM clients WHERE UPPER(client_id) = UPPER(%s) OR LOWER(email) = LOWER(%s)
```

**Inscription : prochain identifiant libre** (C10059, C10060…) :

```sql
INSERT INTO clients (client_id, ...)
SELECT 'C' || LPAD((COALESCE(MAX(SUBSTRING(client_id FROM 2)::INT), 0) + 1)::TEXT, 5, '0'), ...
FROM clients WHERE client_id ~ '^C[0-9]+$'
ON CONFLICT (client_id) DO NOTHING
```

**Sécurité :** les mots de passe sont hachés (PBKDF2-SHA256 avec sel) et la session est un jeton
signé (HMAC-SHA256) valable 7 jours (`server/auth.py`).
