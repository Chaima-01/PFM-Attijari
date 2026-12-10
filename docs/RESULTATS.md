# Résultats des modèles d'IA

Ce document regroupe **tous les résultats chiffrés** des deux modèles de machine learning de
PFM Attijari (accuracy, précision, rappel, F1, matrices de confusion, contrôle du surapprentissage),
**où ils se trouvent** et **quel code les produit**.

---

## 1. Où sont les choses

| Quoi | Où |
|---|---|
| Script qui calcule **toutes** les métriques et les graphiques | [`pfm-ai/evaluation/evaluer_modeles.py`](../pfm-ai/evaluation/evaluer_modeles.py) |
| Métriques brutes (générées automatiquement) | [`docs/figures/metriques.md`](figures/metriques.md) |
| Matrice de confusion : catégorisation, test | [`docs/figures/m1_confusion_test.png`](figures/m1_confusion_test.png) |
| Matrice de confusion : catégorisation, opérations réelles | [`docs/figures/m2_confusion_reel.png`](figures/m2_confusion_reel.png) |
| Matrice de confusion : Isolation Forest | [`docs/figures/m3_confusion_anomalies.png`](figures/m3_confusion_anomalies.png) |
| Distribution des scores d'anomalie | [`docs/figures/m4_scores_anomalies.png`](figures/m4_scores_anomalies.png) |
| Modèle de catégorisation (entraînement + prédiction) | [`pfm-ai/app/services/categorisation.py`](../pfm-ai/app/services/categorisation.py) |
| Modèle de dépenses inhabituelles (entraînement + détection) | [`pfm-ai/app/services/anomalies.py`](../pfm-ai/app/services/anomalies.py) |
| Modèles entraînés | `pfm-ai/models/category_model.pkl`, `pfm-ai/models/anomaly_model.pkl` |
| Tests automatiques (12) | `pfm-ai/tests/` (dont [`test_anomalies.py`](../pfm-ai/tests/test_anomalies.py)) |
| Les mêmes résultats rédigés dans le rapport | Chapitre 4.2 et 4.3 de [`docs/rapport/`](rapport/) |

**Relancer l'évaluation** (environ 1 minute, régénère les chiffres et les 4 graphiques) :

```powershell
cd H:\Projet-Stage\pfm-ai
python evaluation/evaluer_modeles.py
```

Utiliser le Python du système (il a `matplotlib`) : le `.venv` du projet ne l'a pas.

---

## 2. Modèle 1 : catégorisation des opérations (TF-IDF + régression logistique)

**Ce qu'il fait :** devine la catégorie d'une opération à partir de son libellé
(« Courses Carrefour » → Alimentation).

### 2.1 Accuracy et F1

| Jeu de données | Nombre | Accuracy | F1 macro |
|---|---|---|---|
| Entraînement (80 % des 3 000 libellés générés) | 2 400 | 1,000 | - |
| Test (20 % des libellés générés, jamais vus) | 600 | 1,000 | 1,000 |
| **Opérations réelles du dataset nettoyé** (jamais vues) | **62 203** | **0,870** | **0,869** |

### 2.2 Précision, rappel et F1 par catégorie (opérations réelles)

| Catégorie | Précision | Rappel | F1 | Opérations |
|---|---|---|---|---|
| Abonnements | 1,000 | 0,669 | 0,802 | 11 540 |
| Alimentation | 1,000 | 0,723 | 0,839 | 15 171 |
| Factures | 0,670 | 0,998 | 0,802 | 7 715 |
| Loisirs | 0,504 | 0,997 | 0,669 | 3 820 |
| Revenu | 1,000 | 0,997 | 0,998 | 4 679 |
| Santé | 1,000 | 0,997 | 0,998 | 7 852 |
| Transport | 0,954 | 1,000 | 0,977 | 11 426 |
| **Moyenne (macro)** | **0,875** | **0,912** | **0,869** | 62 203 |

Sur le test classique (600 libellés), les 8 catégories ont précision = rappel = F1 = 1,000.

### 2.3 Matrice de confusion (opérations réelles)

![Matrice de confusion](figures/m2_confusion_reel.png)

**Comment la lire :** chaque ligne est la vraie catégorie, chaque colonne la catégorie prédite.
La diagonale = bien classé.

- 5 catégories sur 7 sont reconnues à 100 %.
- **Abonnements → Factures (33 %)** : c'est presque uniquement **Topnet** (3 786 opérations). Le modèle a
  appris « TOPNET INTERNET » comme une facture.
- **Alimentation → Loisirs (25 %)** : c'est **Aziza** (3 754 opérations), une enseigne absente des
  exemples d'entraînement. Plus **Géant Mall → Transport** (412).

### 2.4 Contrôle du surapprentissage (overfitting)

| | Accuracy |
|---|---|
| Entraînement | 1,000 |
| Test (même générateur) | 1,000 |
| Opérations réelles (autre source) | **0,870** |

- **Entraînement = test** : pas d'écart, donc pas de surapprentissage visible au sens classique.
- **Mais** le 1,000 sur le test n'est pas fiable : les 3 000 libellés viennent d'environ 90 modèles de
  phrases, donc le test contient des phrases presque identiques à l'entraînement (**fuite de données**).
- Le **vrai** chiffre est donc **87 %** sur les opérations réelles. La baisse de 1,000 à 0,870 montre que
  le modèle généralise moins bien hors de ses exemples, à cause de quelques commerçants inconnus.

**Code** ([`evaluer_modeles.py`](../pfm-ai/evaluation/evaluer_modeles.py)) :

```python
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
modele = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2), max_features=5000, analyzer="char_wb")),
    ("clf", LogisticRegression(C=10, max_iter=1000)),
]).fit(X_train, y_train)

acc_train = accuracy_score(y_train, modele.predict(X_train))   # contrôle du surapprentissage
y_pred = modele.predict(X_test)
print(accuracy_score(y_test, y_pred), f1_score(y_test, y_pred, average="macro"))
print(classification_report(y_test, y_pred))                   # précision, rappel, F1 par catégorie

# Test sur les vraies opérations (commerçant + description)
texte_reel = (reel["merchant"].fillna("") + " " + reel["description"].fillna("")).str.lower()
pred_reel = modele.predict(texte_reel)
confusion_matrix(reel["category"], pred_reel, normalize="true")
```

---

## 3. Modèle 2 : dépenses inhabituelles (Isolation Forest)

**Ce qu'il fait :** signale les dépenses qui sortent des habitudes du client
(« Clinique Pasteur −385 DT : 19,9× votre dépense habituelle »).

### 3.1 Protocole

Le dataset n'a **pas d'étiquette « fraude »**. On crée donc des anomalies connues :

1. Les clients sont séparés : **80 % pour l'entraînement**, **20 % pour le test** (séparation
   **par client**, pour que le modèle n'ait jamais vu les habitudes des clients de test).
2. Dans le test, **2 % des dépenses sont multipliées par 5 à 20** : ce sont les vraies anomalies.
3. On compare le modèle à une **règle simple** : « signaler si montant > 3 × la médiane du client ».

- Entraînement : 57 386 dépenses
- Test : 15 383 dépenses de 1 938 autres clients, dont **307 anomalies injectées**

### 3.2 Précision, rappel, F1

| Méthode | Précision | Rappel | F1 | Alertes |
|---|---|---|---|---|
| **Isolation Forest (notre modèle)** | **0,623** | 0,850 | **0,719** | 419 |
| Règle simple (montant > 3 × médiane) | 0,195 | 0,896 | 0,320 | 1 413 |

- **Précision 0,623** : sur 100 alertes, 62 sont de vraies anomalies (la règle : seulement 20).
- **Rappel 0,850** : le modèle retrouve 85 % des anomalies.
- **F1 0,719 contre 0,320** : le modèle est plus de deux fois meilleur que la règle, surtout parce qu'il
  fait **trois fois moins de fausses alertes**.

### 3.3 Matrice de confusion

|  | Prédit normal | Prédit inhabituel |
|---|---|---|
| **Vraiment normal** | 14 918 (VN) | 158 (FP) |
| **Vraiment inhabituel** | 46 (FN) | 261 (VP) |

![Matrice de confusion Isolation Forest](figures/m3_confusion_anomalies.png)

![Distribution des scores](figures/m4_scores_anomalies.png)

Les dépenses normales (gris) restent sous le seuil, les anomalies (orange) se regroupent au-dessus.

### 3.4 Contrôle du surapprentissage

L'Isolation Forest est **non supervisé** : il n'apprend pas d'étiquettes, donc il n'y a pas
d'« accuracy d'entraînement » à comparer. Le risque de surapprentissage est contrôlé autrement :

- le modèle est évalué sur des **clients qu'il n'a jamais vus** (séparation par client) ;
- `contamination=0.05` et le filtre « ≥ 1,5 × l'habitude » évitent qu'il signale trop de choses ;
- la **comparaison avec une règle simple** montre que le gain vient bien du modèle.

**Limite :** les anomalies injectées sont faciles (montants × 5 à 20). Une vraie fraude peut prendre
d'autres formes ; ces chiffres sont donc optimistes.

**Code** ([`evaluer_modeles.py`](../pfm-ai/evaluation/evaluer_modeles.py)) :

```python
# Séparation par client : 80 % entraînement, 20 % test
test_clients = set(rng.choice(clients, size=len(clients) // 5, replace=False))
train = dep[~dep["client_id"].isin(test_clients)]
test = dep[dep["client_id"].isin(test_clients)].copy()

# Injection de 2 % d'anomalies connues (montant × 5 à 20)
idx = rng.choice(test.index, size=int(len(test) * 0.02), replace=False)
test.loc[idx, "m"] *= rng.uniform(5, 20, size=len(idx))
test.loc[idx, "anomalie"] = 1

iso = IsolationForest(n_estimators=100, contamination=0.05, random_state=42).fit(X_tr)
pred_iso = ((iso.predict(X_te) == -1) & (test["m"].values >= 1.5 * hab_te)).astype(int)
pred_regle = (test["m"].values > 3 * hab_te).astype(int)

precision_score(vrai, pred_iso), recall_score(vrai, pred_iso), f1_score(vrai, pred_iso)
confusion_matrix(vrai, pred_iso)
```

### 3.5 Résultat sur tout le dataset

- 805 dépenses signalées chez 649 clients
- une dépense signalée vaut en médiane **6,6 fois** l'habitude du client
- temps de calcul : environ **0,02 s par client**

---

## 4. Résumé en une phrase

| Modèle | Résultat clé |
|---|---|
| Catégorisation | **87 %** d'accuracy sur 62 203 opérations réelles (F1 macro 0,869) |
| Dépenses inhabituelles | **F1 = 0,72** (précision 0,62, rappel 0,85), contre 0,32 pour une règle simple |
