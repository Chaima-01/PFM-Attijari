# Journal de nettoyage

Généré par `nettoyage.py` / `nettoyage.ipynb`. Une ligne par décision.

|              |   lignes brutes |   lignes propres |   lignes rejetées |   doublons supprimés |
|:-------------|----------------:|-----------------:|------------------:|---------------------:|
| clients      |           10275 |            10002 |                89 |                  184 |
| transactions |           83500 |            77461 |              2858 |                 3181 |

## clients

| étape                          | décision                                                     |   lignes |
|:-------------------------------|:-------------------------------------------------------------|---------:|
| Valeurs manquantes             | N/A, null, -, NaN, ?, vide → NA                              |     5260 |
| Doublons exacts                | supprimés                                                    |      184 |
| client_id                      | lignes sans identifiant rejetées                             |        8 |
| Texte nom                      | espaces réduits, casse « Titre »                             |      542 |
| Texte prenom                   | espaces réduits, casse « Titre »                             |      454 |
| Harmoniser sexe                | 11 valeurs → 2                                               |     1813 |
| Harmoniser ville               | 37 valeurs → 9                                               |     1588 |
| Harmoniser situation_familiale | 16 valeurs → 4                                               |     1384 |
| Harmoniser type_compte         | 12 valeurs → 3                                               |     1430 |
| date_naissance                 | date illisible ou impossible → NA                            |        3 |
| date_naissance                 | âge hors de 18-100 ans → NA                                  |        2 |
| date_inscription               | date illisible ou impossible → NA                            |        0 |
| date_inscription               | inscription avant la naissance → NA                          |      203 |
| age                            | âge saisi incohérent avec la naissance → recalculé           |      361 |
| age                            | âge aberrant (<18 ou >100) sans date de naissance → NA       |        1 |
| email                          | adresse invalide → NA                                        |      237 |
| telephone                      | format unifié +216XXXXXXXX                                   |     8381 |
| telephone                      | numéro invalide (longueur) → NA                              |     1083 |
| revenu_mensuel                 | texte converti en nombre (virgule, DT, k…)                   |     2601 |
| revenu_mensuel                 | illisible → NA                                               |        0 |
| revenu_mensuel                 | aberrant (hors 100-100 000 TND) → NA                         |        6 |
| nb_enfants                     | valeur invalide (1.5, -1, 12…) → NA ; « deux » → 2           |      115 |
| Doublons                       | doublons révélés par la normalisation supprimés              |        0 |
| Doublons                       | même client_id en conflit : ligne la plus complète conservée |       21 |
| Doublons                       | même personne (e-mail + naissance) : identifiants fusionnés  |       60 |

## transactions

| étape                     | décision                                                  |   lignes |
|:--------------------------|:----------------------------------------------------------|---------:|
| Valeurs manquantes        | N/A, null, -, NaN, ?, vide → NA                           |    22657 |
| Doublons exacts           | supprimés                                                 |     2529 |
| transaction_id            | lignes sans identifiant rejetées                          |       30 |
| client_id                 | format unifié C00000                                      |     5027 |
| client_id                 | rattaché au client conservé après fusion                  |        0 |
| Harmoniser merchant       | 79 valeurs → 21                                           |     6330 |
| merchant                  | commerçant manquant retrouvé dans la description          |     2234 |
| Harmoniser category       | 41 valeurs → 9                                            |    12326 |
| category                  | incohérente avec le commerçant → corrigée                 |     3056 |
| category                  | manquante → déduite du commerçant                         |     3945 |
| Harmoniser payment_method | 14 valeurs → 3                                            |    15579 |
| amount                    | montant manquant ou illisible : rejeté                    |     1574 |
| currency                  | tnd, DT, dinar… → TND                                     |     5827 |
| currency                  | montant en EUR converti en TND (× 3.4)                    |     2290 |
| amount                    | signe corrigé (dépense écrite en positif)                 |     3613 |
| amount                    | montant nul : rejeté                                      |        4 |
| amount                    | montant aberrant : rejeté                                 |       51 |
| date                      | date illisible ou impossible → NA                         |        5 |
| date                      | hors période janvier-juin 2026 → NA                       |        3 |
| Doublons                  | quasi-doublons (identiques après normalisation) supprimés |      652 |
| Doublons                  | même transaction_id en conflit : première ligne conservée |      252 |
| client_id                 | client inconnu ou manquant : rejeté                       |      947 |

## Motifs de rejet

|                                                           |   lignes |
|:----------------------------------------------------------|---------:|
| ('clients', 'identifiant client manquant')                |        8 |
| ('clients', 'même identifiant, informations différentes') |       21 |
| ('clients', 'même personne sous un autre identifiant')    |       60 |
| ('transactions', 'client absent de la table clients')     |      947 |
| ('transactions', 'identifiant de transaction manquant')   |       30 |
| ('transactions', 'montant aberrant (IQR)')                |       51 |
| ('transactions', 'montant manquant ou illisible')         |     1574 |
| ('transactions', 'montant nul')                           |        4 |
| ('transactions', 'même identifiant, montant différent')   |      252 |
