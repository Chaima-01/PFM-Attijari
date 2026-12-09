# Métriques des modèles

Généré par `pfm-ai/evaluation/evaluer_modeles.py`.

## 1. Catégorisation (TF-IDF + régression logistique)

- Exemples : 3000 (entraînement 2400, test 600), 8 catégories
- Accuracy entraînement : **1.000**
- Accuracy test : **1.000**
- F1 macro test : **1.000**

```
              precision    recall  f1-score   support

 Abonnements      1.000     1.000     1.000        70
Alimentation      1.000     1.000     1.000        98
    Factures      1.000     1.000     1.000        62
     Loisirs      1.000     1.000     1.000        85
      Revenu      1.000     1.000     1.000        57
       Santé      1.000     1.000     1.000        75
   Transport      1.000     1.000     1.000        91
   Éducation      1.000     1.000     1.000        62

    accuracy                          1.000       600
   macro avg      1.000     1.000     1.000       600
weighted avg      1.000     1.000     1.000       600
```

### Test sur les opérations réelles du dataset

- Opérations testées : 62203 (catégories connues du modèle)
- Accuracy : **0.870**
- F1 macro : **0.869**

```
              precision    recall  f1-score   support

 Abonnements      1.000     0.669     0.802     11540
Alimentation      1.000     0.723     0.839     15171
    Factures      0.670     0.998     0.802      7715
     Loisirs      0.504     0.997     0.669      3820
      Revenu      1.000     0.997     0.998      4679
       Santé      1.000     0.997     0.998      7852
   Transport      0.954     1.000     0.977     11426

    accuracy                          0.870     62203
   macro avg      0.875     0.912     0.869     62203
weighted avg      0.920     0.870     0.875     62203
```

Catégories du dataset que le modèle ne connaît pas : Restaurants, Shopping

## 2. Dépenses inhabituelles (Isolation Forest)

- Entraînement : 57386 dépenses ; test : 15383 dépenses de 1938 autres clients
- Anomalies injectées dans le test : 307 (dépenses multipliées par 5 à 20)

| Méthode | Précision | Rappel | F1 | Dépenses signalées |
|---|---|---|---|---|
| Isolation Forest (modèle du projet) | 0.623 | 0.850 | 0.719 | 419 |
| Règle simple : montant > 3 × médiane | 0.195 | 0.896 | 0.320 | 1413 |

Matrice de confusion (Isolation Forest) : VN=14918, FP=158, FN=46, VP=261
