# Jeu de données « sale » : 10 000 clients bancaires

Deux fichiers fictifs et **volontairement sales**, pour pratiquer chaque étape d'une analyse de données :

| Fichier | Table PostgreSQL | Lignes | Contenu |
|---|---|---|---|
| `clients_bruts.csv` | `clients_bruts` | 10 275 | 10 000 clients, plus des doublons |
| `transactions_brutes.csv` | `transactions_brutes` | 83 500 | transactions de janvier à juin 2026 |

Pour tout régénérer à l'identique : `python generer_donnees.py`.
Pour recharger PostgreSQL : voir l'en-tête de `charger_postgres.sql`.

## Ouvrir la base PostgreSQL

```powershell
docker exec -it pfm-attijari-postgres-1 psql -U postgres -d analyse_donnees
```

Toutes les colonnes sont en `TEXT`. La colonne `ligne` donne le numéro de ligne du CSV.
Les cellules vides du CSV sont devenues `NULL`.

## Colonnes

### `clients_bruts`
| Colonne | Format attendu une fois propre |
|---|---|
| `client_id` | `C00001` … `C10000`, unique |
| `nom`, `prenom` | texte, casse homogène |
| `sexe` | `F` ou `M` |
| `date_naissance` | date `AAAA-MM-JJ` |
| `age` | entier, cohérent avec la date de naissance |
| `ville` | Tunis, Sfax, Sousse, Ariana, Nabeul, Bizerte, Monastir, Gabès, Kairouan |
| `email` | adresse valide |
| `telephone` | `+216` suivi de 8 chiffres |
| `date_inscription` | date `AAAA-MM-JJ`, postérieure à la naissance |
| `revenu_mensuel` | nombre décimal en TND |
| `situation_familiale` | Célibataire, Marié(e), Divorcé(e), Veuf(ve) |
| `nb_enfants` | entier de 0 à 5 |
| `type_compte` | Courant, Épargne, Premium |

### `transactions_brutes`
| Colonne | Format attendu une fois propre |
|---|---|
| `transaction_id` | entier unique |
| `client_id` | doit exister dans `clients_bruts` |
| `date` | date `AAAA-MM-JJ`, entre 2026-01-01 et 2026-06-30 |
| `merchant` | nom du commerçant |
| `category` | Alimentation, Factures, Abonnements, Transport, Santé, Shopping, Restaurants, Loisirs, Revenu |
| `amount` | nombre décimal : négatif pour une dépense, positif pour un revenu |
| `currency` | `TND` (1 EUR ≈ 3,4 TND) |
| `payment_method` | Carte, Espèces, Virement |
| `description` | texte libre (peut rester vide) |

## Étapes à suivre

1. **Comprendre les données** : dimensions, types, aperçu, valeurs distinctes par colonne.
2. **Nettoyer les données**, une table après l'autre :
   - repérer toutes les formes de valeurs manquantes, pas seulement les cellules vides ;
   - supprimer les doublons exacts, puis retrouver les clients inscrits deux fois ;
   - convertir les dates et les nombres écrits dans plusieurs formats ;
   - harmoniser les valeurs texte (sexe, ville, catégories, moyens de paiement…) ;
   - contrôler la cohérence : âge et date de naissance, inscription après la naissance, catégorie et commerçant ;
   - détecter les valeurs aberrantes et décider quoi en faire ;
   - normaliser `client_id` dans les deux tables, puis vérifier la jointure (transactions sans client).
3. **Explorer (EDA)** : distributions de l'âge, du revenu et des montants ; dépenses par catégorie, par mois et par ville.
4. **Analyser** en croisant les deux tables : dépenses selon l'âge, le revenu ou le type de compte ; taux d'épargne ; clients les plus actifs ; clients sans aucune transaction.
5. **Visualiser et conclure** : 3 à 5 graphiques et des conclusions claires.

Conseil : notez chaque décision de nettoyage (combien de lignes touchées, pourquoi). Ce journal fait partie du rendu.

`CORRIGE_anomalies.md` liste toutes les anomalies introduites. **Ne l'ouvrez qu'après votre propre nettoyage.**

## Nettoyage réalisé

`nettoyage.ipynb` (même code dans `nettoyage.py`) applique les étapes ci-dessus et produit :

| Fichier | Contenu |
|---|---|
| `clients_propres.csv`, `transactions_propres.csv` | données nettoyées, aussi chargées dans PostgreSQL : tables typées `clients` et `transactions` (`charger_propres_postgres.sql`) |
| `rejets_clients.csv`, `rejets_transactions.csv` | lignes écartées, avec leur motif |
| `journal_nettoyage.md` | chaque décision et le nombre de lignes concernées |
| `figures/` | les graphiques de l'exploration |

Pour tout relancer : `python nettoyage.py`, puis recharger PostgreSQL (voir l'en-tête de `charger_propres_postgres.sql`).

## Analyse des données propres

`analyse.ipynb` (même code dans `analyse.py`) répond à cinq questions, avec 10 graphiques
(`figures/a1_…` à `figures/a10_…`) et une conclusion : profil des clients, répartition des
dépenses, moyens de paiement, concentration des dépenses, segmentation RFM.

## Démarrage en Python

```python
import pandas as pd
clients = pd.read_csv("clients_bruts.csv", dtype=str, keep_default_na=False)
tx      = pd.read_csv("transactions_brutes.csv", dtype=str, keep_default_na=False)
clients.info(); tx.info()
```

Lire toutes les colonnes en texte (`dtype=str`) évite que pandas devine mal les types avant le nettoyage.
