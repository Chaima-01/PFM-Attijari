"""Détection des dépenses inhabituelles avec un Isolation Forest (scikit-learn).

Idée : une dépense est « inhabituelle » si elle s'écarte beaucoup de ce que dépense
habituellement le client dans cette catégorie, et de ce qui est normal pour la catégorie
chez tous les clients. L'Isolation Forest isole les points rares : plus il faut peu de
coupures aléatoires pour isoler une dépense, plus elle est anormale.

Caractéristiques (features) d'une dépense :
  1. log du montant ;
  2. écart au montant habituel du client dans la catégorie (log du rapport à sa médiane) ;
  3. écart à la catégorie chez tous les clients (score z du log du montant).

Entraînement sur les opérations nettoyées du dataset (data-analysis/transactions_propres.csv) :
    cd pfm-ai && python -m app.services.anomalies
"""
import math
import os
from statistics import median

import joblib
import numpy as np

RACINE_IA = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL_PATH = os.path.join(RACINE_IA, "models", "anomaly_model.pkl")
DATASET = os.path.join(os.path.dirname(RACINE_IA), "data-analysis", "transactions_propres.csv")

MIN_HISTORIQUE = 3        # moins de 3 dépenses dans la catégorie : on prend la médiane de tous les clients
CONTAMINATION = 0.05      # part des dépenses les plus atypiques (5 %), en hausse comme en baisse


def _features(montant, mediane_client, stats_cat):
    log_m = math.log1p(montant)
    rapport = math.log((montant + 1) / (mediane_client + 1))
    z = (log_m - stats_cat["moy_log"]) / (stats_cat["ecart_log"] or 1.0)
    return [log_m, rapport, z]


def _stats_categories(depenses):
    """depenses : liste de (client, categorie, montant>0). Statistiques par catégorie."""
    par_cat = {}
    for _, cat, m in depenses:
        par_cat.setdefault(cat, []).append(m)
    stats = {}
    for cat, montants in par_cat.items():
        logs = np.log1p(montants)
        stats[cat] = {"mediane": float(median(montants)), "moy_log": float(logs.mean()),
                      "ecart_log": float(logs.std())}
    tous = np.log1p([m for _, _, m in depenses])
    stats["_global"] = {"mediane": float(median(m for _, _, m in depenses)),
                        "moy_log": float(tous.mean()), "ecart_log": float(tous.std())}
    return stats


def _medianes_client(depenses):
    par_cle = {}
    for client, cat, m in depenses:
        par_cle.setdefault((client, cat), []).append(m)
    return {cle: median(v) for cle, v in par_cle.items() if len(v) >= MIN_HISTORIQUE}


def train_model(chemin=DATASET):
    import pandas as pd
    from sklearn.ensemble import IsolationForest

    df = pd.read_csv(chemin, usecols=["client_id", "category", "amount"])
    df = df[(df["amount"] < 0) & df["category"].notna()]
    depenses = list(zip(df["client_id"], df["category"], (-df["amount"]).astype(float)))

    stats = _stats_categories(depenses)
    medianes = _medianes_client(depenses)
    X = np.array([_features(m, medianes.get((c, cat), stats[cat]["mediane"]), stats[cat])
                  for c, cat, m in depenses])

    modele = IsolationForest(n_estimators=100, contamination=CONTAMINATION, random_state=42).fit(X)
    taux = float((modele.predict(X) == -1).mean())
    joblib.dump({"modele": modele, "stats": stats}, MODEL_PATH)
    print(f"{len(X)} dépenses, {taux:.1%} signalées comme inhabituelles → {MODEL_PATH}")
    return modele, stats


_cache = None


def load_model():
    global _cache
    if _cache is None:
        _cache = joblib.load(MODEL_PATH)
    return _cache


def detect_anomalies(transactions, limite=5):
    """transactions : opérations d'UN client (dict avec id, merchant, category, amount, date).

    Renvoie ses dépenses inhabituelles, des plus anormales aux moins anormales, avec le
    montant habituel et un indice de 0 à 100 (100 = très inhabituel).
    """
    charge = load_model()
    modele, stats = charge["modele"], charge["stats"]
    depenses = [t for t in transactions if (t.get("amount") or 0) < 0]
    if not depenses:
        return []

    triplets = [(None, t.get("category") or "_global", -t["amount"]) for t in depenses]
    medianes = _medianes_client(triplets)
    lignes, X = [], []
    for t, (_, cat, m) in zip(depenses, triplets):
        stats_cat = stats.get(cat, stats["_global"])
        habituel = medianes.get((None, cat), stats_cat["mediane"])
        lignes.append((t, cat, m, habituel))
        X.append(_features(m, habituel, stats_cat))

    X = np.array(X)
    anormal = modele.predict(X) == -1
    scores = -modele.score_samples(X)           # plus grand = plus anormal
    seuil = -modele.offset_                     # score à partir duquel le modèle dit « anormal »
    resultat = []
    for (t, cat, m, habituel), est_anormal, s in zip(lignes, anormal, scores):
        if est_anormal and m >= 1.5 * habituel:  # seules les dépenses nettement plus élevées que d'habitude
            resultat.append({
                "id": t.get("id"), "merchant": t.get("merchant"), "category": t.get("category"),
                "date": t.get("date"), "amount": t["amount"], "montantHabituel": round(habituel, 3),
                "fois": round(m / habituel, 1) if habituel > 0 else None,
                # 50 au seuil du modèle, 100 pour les dépenses les plus atypiques
                "indice": int(min(100, max(50, round(50 + (s - seuil) * 500)))),
            })
    resultat.sort(key=lambda r: r["indice"], reverse=True)
    return resultat[:limite]


if __name__ == "__main__":
    train_model()
