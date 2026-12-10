# Les modèles d'IA et les données de PFM Attijari

Ce document explique simplement **quels modèles d'IA** l'application utilise, **d'où viennent
les données**, et **comment nous les avons nettoyées et analysées**.

Pour les chiffres d'évaluation détaillés des modèles, voir [RESULTATS.md](RESULTATS.md).

---

## 1. Les modèles d'IA utilisés

L'application a **trois vrais modèles d'IA**. Deux autres fonctions sont de simples calculs, et
nous le disons clairement.

| # | Fonction | Modèle | Type | Code |
|---|---|---|---|---|
| 1 | Deviner la catégorie d'une opération | **TF-IDF + régression logistique** | Machine learning supervisé (classification de texte) | [`categorisation.py`](../pfm-ai/app/services/categorisation.py) |
| 2 | Repérer les dépenses inhabituelles | **Isolation Forest** | Machine learning non supervisé (détection d'anomalies) | [`anomalies.py`](../pfm-ai/app/services/anomalies.py) |
| 3 | Assistant financier (chat) et conseils | **Llama 3.3 70B** (via Groq) | Grand modèle de langage (LLM) | [`chat.py`](../pfm-ai/app/api/chat.py) |
| - | Score financier sur 100 | Règles fixes | Pas d'IA | [`score.py`](../pfm-ai/app/services/score.py) |
| - | Prévision du solde à 30 jours | Moyennes journalières | Pas d'IA | [`prevision.py`](../pfm-ai/app/services/prevision.py) |

Tous les modèles de machine learning viennent de la bibliothèque **scikit-learn**. Ils sont
sauvegardés avec **joblib** dans `pfm-ai/models/` et servis par une API **FastAPI**.

### 1.1 Catégorisation : TF-IDF + régression logistique

**Exemple :** « Courses Carrefour » → **Alimentation** (avec un pourcentage de confiance).

**Comment ça marche :**

1. **TF-IDF** transforme le texte en nombres. Le libellé est découpé en petits morceaux de lettres
   (« co », « ou », « ca »…). Chaque morceau reçoit un poids : un morceau rare et caractéristique
   compte plus qu'un morceau présent partout. Découper en lettres plutôt qu'en mots rend le modèle
   tolérant aux fautes et abréviations (« MONOPRIX », « MONOP. », « MONOPRIX LAC 2 »).
2. **La régression logistique** apprend quels morceaux vont avec quelle catégorie. Pour un nouveau
   libellé, elle donne une probabilité par catégorie et garde la plus forte.

**Pourquoi ce modèle :** il s'entraîne en quelques secondes, pèse moins de 1 Mo (important sur
Vercel) et donne un indice de confiance que l'application affiche.

**Entraîné sur :** 3 000 libellés bancaires générés (`pfm-ai/app/data/dataset.py`), 8 catégories.

**Résultat :** **87 %** de bonnes réponses sur 62 203 opérations réelles du dataset jamais vues.

```python
Pipeline([
    ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 2), max_features=5000)),
    ("clf",   LogisticRegression(C=10, max_iter=1000)),
])
```

### 1.2 Dépenses inhabituelles : Isolation Forest

**Exemple :** « Clinique Pasteur −385 DT : 19,9 fois votre dépense habituelle (19 DT) ».

**Comment ça marche :** le modèle construit 100 arbres qui coupent les données au hasard. Une
dépense normale ressemble à beaucoup d'autres : il faut beaucoup de coupures pour l'isoler. Une
dépense rare est isolée en très peu de coupures : elle est « anormale ». Le modèle n'a pas besoin
d'exemples de fraude étiquetés.

**Ce qu'il regarde pour chaque dépense :**

1. le montant (en logarithme) ;
2. l'écart avec ce que **ce client** dépense d'habitude dans cette catégorie ;
3. l'écart avec ce qui est normal pour cette catégorie **chez tous les clients**.

**Entraîné sur :** les 72 769 dépenses du dataset nettoyé. Une dépense est signalée si le modèle
la juge anormale **et** si elle vaut au moins 1,5 fois l'habitude du client.

**Résultat :** F1 = **0,72**, contre 0,32 pour une règle simple « montant > 3 × la médiane ».

```python
IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
```

### 1.3 Assistant financier : Llama 3.3 70B

Un grand modèle de langage open source de Meta, appelé via le service Groq. Avant chaque question,
l'API lui envoie les **vrais chiffres du client connecté** (revenus, dépenses par catégorie,
budgets, objectifs) pour qu'il réponde avec des données réelles et n'invente pas de chiffres.
Sans clé `GROQ_API_KEY`, l'assistant répond avec des phrases préparées choisies par mots-clés.

---

## 2. Le dataset

### 2.1 D'où viennent les données

Pour des raisons de confidentialité, nous n'avions pas accès à de vraies données bancaires. Nous
avons donc écrit un **générateur** ([`generer_donnees.py`](../data-analysis/generer_donnees.py)) qui
crée des données **fictives mais réalistes** : villes tunisiennes, commerçants tunisiens réels
(Monoprix, Aziza, Agil, STEG, Topnet, Clinique Pasteur…), montants en dinars.

Le générateur ajoute **volontairement des erreurs** pour reproduire un vrai projet : doublons,
fautes de frappe, formats mélangés, valeurs manquantes, montants aberrants.

### 2.2 Les fichiers

| Fichier | Lignes | Contenu |
|---|---|---|
| `clients_bruts.csv` | 10 275 | clients avant nettoyage (avec doublons) |
| `transactions_brutes.csv` | 83 500 | opérations avant nettoyage |
| `clients_propres.csv` | **10 002** | clients après nettoyage |
| `transactions_propres.csv` | **77 461** | opérations après nettoyage |
| `rejets_clients.csv`, `rejets_transactions.csv` | 89 et 2 858 | lignes écartées, avec leur motif |
| `journal_nettoyage.md` | - | chaque décision de nettoyage et le nombre de lignes touchées |

Tous ces fichiers sont dans [`data-analysis/`](../data-analysis/).

### 2.3 Les colonnes

**Clients (14 colonnes)**

| Colonne | Exemple | Description |
|---|---|---|
| `client_id` | C00001 | identifiant unique |
| `nom`, `prenom`, `sexe` | Riahi, Asma, F | identité |
| `date_naissance`, `age` | 1995-12-02, 30 | âge de 19 à 89 ans (médiane 49) |
| `ville` | Gabès | 9 villes (Tunis, Sfax, Sousse, Ariana, Nabeul, Monastir, Bizerte, Gabès, Kairouan) |
| `email`, `telephone` | +216… | contact |
| `date_inscription` | 2017-04-20 | date d'ouverture du compte |
| `revenu_mensuel` | 2851.14 | en TND (médiane 2 105 TND) |
| `situation_familiale`, `nb_enfants` | Divorcé(e), 2 | famille |
| `type_compte` | Courant | Courant (5 961), Épargne (2 867), Premium (960) |

**Transactions (10 colonnes)**

| Colonne | Exemple | Description |
|---|---|---|
| `transaction_id` | 1000001 | identifiant unique |
| `client_id` | C05945 | lien vers le client |
| `date` | 2026-02-12 | du 1er janvier au 30 juin 2026 |
| `merchant` | Agil Station | 21 commerçants |
| `category` | Transport | 9 catégories (voir ci-dessous) |
| `amount` | -74.792 | négatif = dépense, positif = revenu (TND) |
| `currency`, `devise_origine` | TND | les montants en euros ont été convertis |
| `payment_method` | Carte | Virement, Espèces ou Carte |
| `description` | Paiement Agil Station | libellé de l'opération |

**Répartition des opérations par catégorie :** Alimentation 15 171, Abonnements 11 540,
Transport 11 426, Santé 7 852, Factures 7 715, Shopping 7 650, Restaurants 7 595,
Revenu 4 679, Loisirs 3 820.

Au total : **72 780 dépenses** (montant médian 49,56 TND) et **4 681 revenus**.

---

## 3. Comment nous avons nettoyé les données

Script : [`nettoyage.py`](../data-analysis/nettoyage.py) (même contenu en notebook :
[`nettoyage.ipynb`](../data-analysis/nettoyage.ipynb)).

**Règle de base :** chaque décision est écrite dans `journal_nettoyage.md`, et aucune ligne ne
disparaît sans trace (elle va dans un fichier de rejets avec son motif).

| Problème | Ce que nous avons fait | Exemple |
|---|---|---|
| Valeurs manquantes déguisées | transformées en vraies valeurs manquantes | « N/A », « null », « - », « ? » |
| Doublons exacts | supprimés | 184 clients, 2 529 opérations |
| Même personne sous deux identifiants | fusionnés (même e-mail + même date de naissance) | 60 clients |
| Texte mal écrit | harmonisé | 37 écritures de villes → 9, 41 catégories → 9, 11 valeurs de sexe → 2 |
| Formats différents | unifiés | téléphone → `+216XXXXXXXX`, revenu « 2,5k DT » → 2500 |
| Mauvaise devise | convertie | 2 290 montants en EUR × 3,4 → TND |
| Incohérences | corrigées | âge recalculé depuis la naissance ; Agil classé en « Santé » → Transport |
| Montants aberrants | rejetés par la méthode IQR | montant > Q3 + 3 × IQR dans sa catégorie |
| Opérations d'un client inconnu | rejetées | - |

**La méthode IQR (écart interquartile)** : dans chaque catégorie, on calcule Q1 (25 %) et Q3 (75 %).
Un montant est rejeté s'il dépasse `Q3 + 3 × (Q3 − Q1)`. Nous avons pris 3 au lieu du 1,5
habituel pour ne retirer que les valeurs vraiment extrêmes.

```python
abs_montant = t["amount"].abs()
q1 = abs_montant.groupby(groupe).transform(lambda s: s.quantile(0.25))
q3 = abs_montant.groupby(groupe).transform(lambda s: s.quantile(0.75))
seuil = q3 + 3 * (q3 - q1)
```

**Résultat du nettoyage :**

| Table | Lignes brutes | Lignes propres | Rejetées | Doublons supprimés |
|---|---|---|---|---|
| clients | 10 275 | 10 002 | 89 | 184 |
| transactions | 83 500 | 77 461 | 2 858 | 3 181 |

---

## 4. Comment nous avons analysé les données

Script : [`analyse.py`](../data-analysis/analyse.py) (notebook : [`analyse.ipynb`](../data-analysis/analyse.ipynb)).
Les 13 graphiques sont dans [`data-analysis/figures/`](../data-analysis/figures/).

L'analyse répond à **cinq questions** :

### Question 1 : qui sont les clients ?

Âge, ville et revenu (graphiques `a1_age_clients.png`, `a2_clients_par_ville.png`,
`a3_revenu_par_compte.png`).

- Tunis regroupe le plus de clients (2 866), devant Sfax et Sousse.
- Les comptes **Premium** ont un revenu médian d'environ **5 900 TND**, trois fois plus que les
  comptes Courant et Épargne (environ 2 000 TND).

### Question 2 : où va l'argent ?

![Dépenses par catégorie](../data-analysis/figures/a4_depenses_par_categorie.png)

- Trois catégories font **plus de 70 % des dépenses** : Shopping (29 %), Alimentation (24 %) et Santé (18 %).
- Graphiques aussi sur les principaux commerçants (`a5`) et l'évolution par mois (`a6`).

### Question 3 : comment les clients paient-ils ?

Virement (27 832 opérations), espèces (23 307) et carte (23 197) sont presque à égalité
(graphique `a7_paiement_par_montant.png`).

### Question 4 : les clients sont-ils tous aussi actifs ?

![Concentration des dépenses](../data-analysis/figures/a8_concentration_depenses.png)

- **20 % des clients font 64 % des dépenses.**
- Conséquence : la moyenne est trompeuse, on compare des **médianes**. C'est aussi pour cela que le
  détecteur de dépenses inhabituelles compare chaque dépense à la médiane du client.

### Question 5 : quels segments de clients ? (méthode RFM)

Chaque client reçoit une note de 1 à 5 sur trois critères :

- **R**écence : jours depuis sa dernière dépense (au 1er juillet 2026) ;
- **F**réquence : nombre de dépenses ;
- **M**ontant : total dépensé.

```python
rfm = depenses.groupby("client_id").agg(
    recence=("date", lambda d: (REF - d.max()).days),
    frequence=("depense", "count"),
    montant=("depense", "sum"))
```

![Segments RFM](../data-analysis/figures/a9_segments_rfm.png)

- Les **Champions** (24 % des clients) font **60 % des dépenses**.
- Les **Endormis** (25 %) n'ont presque plus d'activité : cible d'une campagne de réactivation.

### Les conclusions principales

1. Trois catégories concentrent plus de 70 % des dépenses : c'est là que les conseils d'économie ont le plus d'effet.
2. Les dépenses sont très concentrées : 20 % des clients font 64 % des dépenses.
3. Les Champions (24 %) font 60 % des dépenses ; les Endormis (25 %) sont à réactiver.
4. Les comptes Premium gagnent trois fois plus mais dépensent autant : fort potentiel d'épargne.
5. Avec des dépenses aussi concentrées, on compare des médianes, pas des moyennes.

> **Limite :** les données sont fictives. Le générateur tire les montants au hasard, donc
> l'absence de différence selon l'âge, le sexe ou la saison vient du générateur, pas de vrais clients.

---

## 5. Quelles données servent à quel modèle

| Données | Utilisées par |
|---|---|
| 3 000 libellés générés (`pfm-ai/app/data/dataset.py`) | entraînement du modèle de catégorisation |
| 62 203 opérations réelles du dataset nettoyé | **test** du modèle de catégorisation |
| 72 769 dépenses du dataset nettoyé | entraînement et test de l'Isolation Forest |
| 10 002 clients et leurs opérations (importés dans Supabase) | l'application : connexion, tableaux de bord, assistant |

---

## 6. Relancer tout le travail

```powershell
cd H:\Projet-Stage\data-analysis
python generer_donnees.py        # crée les données brutes
python nettoyage.py              # nettoie et écrit le journal
python analyse.py                # analyse et 13 graphiques

cd ..\pfm-ai
python -m app.services.categorisation   # entraîne le modèle de catégorisation
python -m app.services.anomalies        # entraîne l'Isolation Forest
python evaluation/evaluer_modeles.py    # métriques et matrices de confusion
```
