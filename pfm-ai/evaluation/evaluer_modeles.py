"""Évaluation des deux modèles de machine learning du projet.

Produit les métriques et les graphiques utilisés dans le rapport (docs/figures/ et
docs/figures/metriques.md). Ne modifie pas les modèles enregistrés dans models/.

    cd pfm-ai
    python evaluation/evaluer_modeles.py

1. Catégorisation (TF-IDF + régression logistique)
   - test classique : 20 % des exemples générés, jamais vus à l'entraînement ;
   - contrôle du surapprentissage : score sur l'entraînement vs sur le test ;
   - test « réel » : les opérations du dataset nettoyé (commerçant + description),
     que le modèle n'a jamais vues et qui ne viennent pas du même générateur.
2. Dépenses inhabituelles (Isolation Forest)
   Le dataset n'a pas d'étiquette « fraude ». On injecte donc des anomalies connues
   (dépenses multipliées par 5 à 20) chez des clients pris au hasard, puis on mesure
   précision, rappel et F1, comparés à une règle simple (montant > 3 × la médiane).
"""
import os
import random
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.ensemble import IsolationForest
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (ConfusionMatrixDisplay, accuracy_score, classification_report,
                             confusion_matrix, f1_score, precision_score, recall_score)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

RACINE_IA = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RACINE_IA))
from app.data.dataset import generate_dataset                      # noqa: E402
from app.services import anomalies as A                            # noqa: E402

DATASET = RACINE_IA.parent / "data-analysis" / "transactions_propres.csv"
SORTIE = RACINE_IA.parent / "docs" / "figures"
SORTIE.mkdir(parents=True, exist_ok=True)
lignes_md = ["# Métriques des modèles\n", "Généré par `pfm-ai/evaluation/evaluer_modeles.py`.\n"]


def md(texte=""):
    print(texte)
    lignes_md.append(texte)


# ═══════════════════════ 1. Catégorisation ═══════════════════════

random.seed(42)
np.random.seed(42)
df = generate_dataset(3000)
X, y = df["description"].str.lower().str.strip(), df["category"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

modele = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2), max_features=5000, analyzer="char_wb")),
    ("clf", LogisticRegression(C=10, max_iter=1000)),
]).fit(X_train, y_train)

acc_train = accuracy_score(y_train, modele.predict(X_train))
y_pred = modele.predict(X_test)
md("## 1. Catégorisation (TF-IDF + régression logistique)\n")
md(f"- Exemples : {len(df)} (entraînement {len(X_train)}, test {len(X_test)}), {y.nunique()} catégories")
md(f"- Accuracy entraînement : **{acc_train:.3f}**")
md(f"- Accuracy test : **{accuracy_score(y_test, y_pred):.3f}**")
md(f"- F1 macro test : **{f1_score(y_test, y_pred, average='macro'):.3f}**\n")
md("```\n" + classification_report(y_test, y_pred, digits=3) + "```\n")

# Test sur les vraies opérations du dataset nettoyé
reel = pd.read_csv(DATASET, usecols=["merchant", "description", "category"]).dropna(subset=["category"])
reel = reel[reel["category"].isin(modele.classes_)]
texte_reel = (reel["merchant"].fillna("") + " " + reel["description"].fillna("")).str.lower().str.strip()
pred_reel = modele.predict(texte_reel)
md("### Test sur les opérations réelles du dataset\n")
md(f"- Opérations testées : {len(reel)} (catégories connues du modèle)")
md(f"- Accuracy : **{accuracy_score(reel['category'], pred_reel):.3f}**")
md(f"- F1 macro : **{f1_score(reel['category'], pred_reel, average='macro'):.3f}**\n")
md("```\n" + classification_report(reel["category"], pred_reel, digits=3, zero_division=0) + "```\n")
absentes = sorted(set(pd.read_csv(DATASET, usecols=["category"])["category"].dropna()) - set(modele.classes_))
md(f"Catégories du dataset que le modèle ne connaît pas : {', '.join(absentes)}\n")

for nom, vrai, predit, titre in [
    ("m1_confusion_test.png", y_test, y_pred, "Catégorisation : matrice de confusion (test)"),
    ("m2_confusion_reel.png", reel["category"], pred_reel, "Catégorisation : matrice de confusion (opérations réelles)"),
]:
    labels = sorted(set(vrai) | set(predit))
    fig, ax = plt.subplots(figsize=(8, 7))
    ConfusionMatrixDisplay(confusion_matrix(vrai, predit, labels=labels, normalize="true"),
                           display_labels=labels).plot(ax=ax, cmap="Oranges", values_format=".2f", colorbar=False)
    ax.set_title(titre, fontsize=12)
    ax.set_xlabel("Catégorie prédite")
    ax.set_ylabel("Vraie catégorie")
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right")
    fig.tight_layout()
    fig.savefig(SORTIE / nom, dpi=130)
    plt.close(fig)


# ═══════════════════════ 2. Dépenses inhabituelles ═══════════════════════

tx = pd.read_csv(DATASET, usecols=["client_id", "category", "amount"])
dep = tx[(tx["amount"] < 0) & tx["category"].notna()].copy()
dep["m"] = -dep["amount"]
dep["anomalie"] = 0

# Jeu d'entraînement (80 % des clients) et jeu de test (20 %), séparés par client
clients = dep["client_id"].unique()
rng = np.random.default_rng(42)
test_clients = set(rng.choice(clients, size=len(clients) // 5, replace=False))
train = dep[~dep["client_id"].isin(test_clients)]
test = dep[dep["client_id"].isin(test_clients)].copy()

# Injection d'anomalies connues dans le test : 2 % des dépenses multipliées par 5 à 20
idx = rng.choice(test.index, size=int(len(test) * 0.02), replace=False)
test.loc[idx, "m"] = test.loc[idx, "m"] * rng.uniform(5, 20, size=len(idx))
test.loc[idx, "anomalie"] = 1


def preparer(d, stats):
    cle = [d["client_id"], d["category"]]
    nb, med = d.groupby(cle)["m"].transform("count"), d.groupby(cle)["m"].transform("median")
    hab = np.where(nb >= A.MIN_HISTORIQUE, med, d["category"].map(lambda c: stats.get(c, stats["_global"])["mediane"]))
    X = np.array([A._features(m, h, stats.get(c, stats["_global"])) for m, h, c in zip(d["m"], hab, d["category"])])
    return X, hab


stats = A._stats_categories(list(zip(train["client_id"], train["category"], train["m"])))
X_tr, _ = preparer(train, stats)
iso = IsolationForest(n_estimators=100, contamination=A.CONTAMINATION, random_state=42).fit(X_tr)
X_te, hab_te = preparer(test, stats)
pred_iso = ((iso.predict(X_te) == -1) & (test["m"].values >= 1.5 * hab_te)).astype(int)
pred_regle = (test["m"].values > 3 * hab_te).astype(int)
vrai = test["anomalie"].values

md("## 2. Dépenses inhabituelles (Isolation Forest)\n")
md(f"- Entraînement : {len(train)} dépenses ; test : {len(test)} dépenses de {len(test_clients)} autres clients")
md(f"- Anomalies injectées dans le test : {int(vrai.sum())} (dépenses multipliées par 5 à 20)\n")
md("| Méthode | Précision | Rappel | F1 | Dépenses signalées |")
md("|---|---|---|---|---|")
for nom, p in [("Isolation Forest (modèle du projet)", pred_iso), ("Règle simple : montant > 3 × médiane", pred_regle)]:
    md(f"| {nom} | {precision_score(vrai, p):.3f} | {recall_score(vrai, p):.3f} | {f1_score(vrai, p):.3f} | {int(p.sum())} |")
md("")
cm = confusion_matrix(vrai, pred_iso)
md(f"Matrice de confusion (Isolation Forest) : VN={cm[0,0]}, FP={cm[0,1]}, FN={cm[1,0]}, VP={cm[1,1]}\n")

fig, ax = plt.subplots(figsize=(5, 4.5))
ConfusionMatrixDisplay(cm, display_labels=["Normale", "Inhabituelle"]).plot(ax=ax, cmap="Oranges", colorbar=False, values_format="d")
ax.set_title("Isolation Forest : matrice de confusion\n(anomalies injectées)", fontsize=11)
ax.set_xlabel("Prédiction")
ax.set_ylabel("Réalité")
fig.tight_layout()
fig.savefig(SORTIE / "m3_confusion_anomalies.png", dpi=130)
plt.close(fig)

# Distribution des scores d'anomalie : normales vs injectées
scores = -iso.score_samples(X_te)
fig, ax = plt.subplots(figsize=(7, 4))
ax.hist(scores[vrai == 0], bins=60, alpha=0.7, label="Dépenses normales", color="#9E9E9E", density=True)
ax.hist(scores[vrai == 1], bins=30, alpha=0.8, label="Anomalies injectées", color="#FF6B00", density=True)
ax.axvline(-iso.offset_, color="#C62828", linestyle="--", label="Seuil du modèle")
ax.set_xlabel("Score d'anomalie (plus grand = plus inhabituel)")
ax.set_ylabel("Densité")
ax.set_title("Isolation Forest : distribution des scores", fontsize=12)
ax.legend()
fig.tight_layout()
fig.savefig(SORTIE / "m4_scores_anomalies.png", dpi=130)
plt.close(fig)

(SORTIE / "metriques.md").write_text("\n".join(lignes_md), encoding="utf-8")
print(f"\nFigures et métriques écrites dans {SORTIE}")
