import pandas as pd
import numpy as np
from datetime import datetime, timedelta

def predict_solde(transactions: list, jours: int = 30) -> dict:
    if not transactions:
        return {"predictions": [], "solde_actuel": 0, "solde_prevu": 0}

    df = pd.DataFrame(transactions)
    df["date"]   = pd.to_datetime(df["date"])
    df["amount"] = pd.to_numeric(df["amount"])

    # Solde actuel
    solde_actuel = float(df["amount"].sum())

    # Dépenses et revenus moyens par jour
    depenses = df[df["amount"] < 0].copy()
    revenus  = df[df["amount"] > 0].copy()

    nb_jours_historique = max(
        (df["date"].max() - df["date"].min()).days, 1
    )

    moy_depense_jour = abs(depenses["amount"].sum()) / nb_jours_historique
    moy_revenu_jour  = revenus["amount"].sum() / nb_jours_historique

    # Génère les prévisions
    predictions = []
    solde_courant = solde_actuel
    today = datetime.now()

    for i in range(1, jours + 1):
        date_pred  = today + timedelta(days=i)
        variation  = moy_revenu_jour - moy_depense_jour
        # Ajoute légère variation aléatoire pour réalisme
        noise      = np.random.normal(0, moy_depense_jour * 0.1)
        solde_courant += variation + noise

        if i in [7, 15, 30] or i == jours:
            predictions.append({
                "date":         date_pred.strftime("%Y-%m-%d"),
                "solde_prevu":  round(solde_courant, 3),
                "jour":         i,
                "tendance":     "hausse" if variation > 0 else "baisse",
            })

    return {
        "solde_actuel":       round(solde_actuel, 3),
        "solde_prevu_30j":    round(solde_courant, 3),
        "variation_prevue":   round(solde_courant - solde_actuel, 3),
        "moy_depense_jour":   round(moy_depense_jour, 3),
        "moy_revenu_jour":    round(moy_revenu_jour, 3),
        "predictions":        predictions,
        "tendance_generale":  "positive" if moy_revenu_jour > moy_depense_jour else "negative",
    }