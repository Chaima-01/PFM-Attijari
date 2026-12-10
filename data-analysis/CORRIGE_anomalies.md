# Corrigé : anomalies introduites

> À lire **après** votre propre nettoyage, pour vérifier que vous n'avez rien oublié.
> Les volumes sont ceux du fichier généré avec la graine fixe.

## Valeurs manquantes déguisées (les deux tables)
Cellule vide (`NULL` dans PostgreSQL), `N/A`, `null`, `-`, `NaN`, `?`.
→ Tout remplacer par une vraie valeur manquante, puis décider : imputer, supprimer ou garder.

## `clients_bruts` (10 275 lignes)

| # | Anomalie | Colonne(s) | Volume | Traitement suggéré |
|---|---|---|---|---|
| 1 | Doublons exacts | toutes | 184 lignes | `drop_duplicates()` / `DISTINCT` |
| 2 | Même personne avec un second identifiant (`C10001`…`C10070`) : nom en majuscules ou téléphone manquant | client_id, nom, telephone | 70 clients | dédoublonner sur e-mail + date de naissance |
| 3 | Même `client_id`, ville différente | client_id, ville | environ 25 cas | choisir une règle et la justifier |
| 4 | `client_id` vide | client_id | 8 lignes | supprimer |
| 5 | Valeurs manquantes | sexe, date_naissance, age, ville, email, telephone, revenu_mensuel, situation_familiale, nb_enfants, type_compte | de 2 à 8 % selon la colonne | voir ci-dessus |
| 6 | Sexe : `Femme`, `f`, `F `, `female`, `HOMME`, `H`, `male`… | sexe | 18 valeurs au lieu de 2 | ramener à `F` / `M` |
| 7 | Nom ou prénom : casse incohérente, espaces en trop | nom, prenom | environ 12 % | `strip()` et `title()` |
| 8 | Formats de date mélangés (6 formats) | date_naissance, date_inscription | environ 30 % | convertir chaque format |
| 9 | Dates impossibles : `2026-02-30`, `31/11/1990`, `00/00/0000`, `1850-05-12`, `2031-01-01` | date_naissance | 5 lignes | invalides, donc `NULL` |
| 10 | Âge incohérent avec la date de naissance | age | environ 4 % | recalculer l'âge depuis la date |
| 11 | Âges aberrants : `-3`, `0`, `7`, `150`, `212`, `999` | age | 6 lignes | recalculer ou `NULL` |
| 12 | Inscription avant la naissance | date_inscription | environ 2 % | signaler, `NULL` |
| 13 | Villes mal écrites : `Souse`, `Binzert`, `Tuniss`, `Gabes`, `SFAX`… | ville | 45 valeurs au lieu de 9 | table de correspondance |
| 14 | E-mails invalides : sans `@`, `@@`, domaine manquant, virgule | email | environ 3 % | regex de validation |
| 15 | Téléphones : `00216…`, `216…`, 8 chiffres seuls, 7 chiffres, chiffre en trop, tirets, parenthèses | telephone | environ 40 % | ne garder que les chiffres puis valider 8 chiffres |
| 16 | Revenus en texte : `2 500,000`, `2500 DT`, `TND 2500`, `2.5k`, espaces | revenu_mensuel | environ 25 % | nettoyer puis `float` |
| 17 | Revenus aberrants : `0`, `1.5`, `-1500`, `250000`, `999999`, `75000000` | revenu_mensuel | 6 lignes | IQR / z-score |
| 18 | Situation familiale : `celibataire`, `single`, `married`, `Mariée`… | situation_familiale | environ 15 % | correspondance vers 4 valeurs |
| 19 | Nombre d'enfants invalide : `deux`, `trois`, `1.5`, `-1`, `12` | nb_enfants | environ 2 % | convertir ou `NULL` |
| 20 | Type de compte : `CC`, `epargne`, `Savings`, `Prem.`… | type_compte | 18 valeurs au lieu de 3 | correspondance |

## `transactions_brutes` (83 500 lignes)

| # | Anomalie | Colonne(s) | Volume | Traitement suggéré |
|---|---|---|---|---|
| 21 | Doublons exacts | toutes | environ 2 400 lignes | `drop_duplicates()` |
| 22 | Quasi-doublons : commerçant en MAJUSCULES, espace en fin de description | merchant, description | 800 lignes | normaliser le texte, puis dédoublonner |
| 23 | Même `transaction_id`, montant différent | transaction_id, amount | 300 cas | garder une ligne et justifier ce choix |
| 24 | `transaction_id` vide | transaction_id | environ 30 lignes | supprimer ou générer |
| 25 | `client_id` mal écrit : `c00042`, `42`, `C-00042`, ` C00042`, `C42` | client_id | environ 8 % | revenir au format `C00042` **avant** la jointure |
| 26 | Client inconnu (absent de `clients_bruts`) | client_id | 120 lignes | lignes orphelines : exclure ou signaler |
| 27 | Formats de date mélangés (6 formats) | date | environ 30 % | convertir chaque format |
| 28 | Dates impossibles ou hors période : `2026-02-30`, `29/02/2026`, `2025-06-31`, `2026-13-01`, `2027-11-05`, `2030-01-01`… | date | 8 lignes | invalides |
| 29 | Montants en texte : `-45,500`, `-45.500 TND`, `-1 250,000`, espaces | amount | environ 25 % | nettoyer puis `float` |
| 30 | Signe perdu : une dépense écrite en positif | amount | environ 5 % | une catégorie autre que Revenu avec un montant > 0 doit être négative |
| 31 | Montants illisibles : `abc`, `45..5`, `--20`, `12,5,0`, `TND`, `#VALEUR!`, `1e3` | amount | 8 lignes | `NaN` (attention, `1e3` se lit comme 1000) |
| 32 | Montants aberrants ou nuls : `99999`, `-150000`, `-250000.5`, `120000`, `0`, `-0.001`… | amount | 10 lignes | IQR / z-score |
| 33 | Catégories mal écrites (casse, accents, fautes, anglais) | category | 49 valeurs au lieu de 9 | correspondance |
| 34 | Catégorie incohérente avec le commerçant | category | environ 4 % | corriger à partir du commerçant |
| 35 | Commerçants mal écrits : casse, espaces, nom tronqué | merchant | environ 15 % | normaliser |
| 36 | Moyens de paiement : `CB`, `Cash`, `VIR`, `carte bancaire`… | payment_method | 20 valeurs au lieu de 3 | correspondance |
| 37 | Devises : `tnd`, `DT`, `TND `, `dinar`, et des montants en `EUR` | currency | environ 10 % ; EUR environ 3 % | harmoniser ; EUR × 3,4 |

## Pièges de la jointure
- Une jointure faite directement sur les `client_id` bruts donne **7 514** transactions sans client. Après normalisation des identifiants, il ne doit rester qu'environ 120 orphelines.
- Environ 290 clients n'ont **aucune** transaction : c'est normal, et ces clients sont intéressants à analyser.
