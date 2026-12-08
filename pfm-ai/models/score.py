def calculate_score(data: dict) -> dict:
    score = 0
    details = []

    total_depenses  = data.get("totalDepenses", 0)
    total_revenus   = data.get("totalRevenus", 1)
    budgets         = data.get("budgets", [])
    objectifs       = data.get("objectifs", [])
    defis_completes = data.get("defisCompletes", 0)
    streak          = data.get("streak", 0)

    # 1 — Taux de dépense (30 pts)
    taux = (total_depenses / total_revenus) * 100 if total_revenus > 0 else 100
    if taux < 50:
        pts = 30
        msg = "Excellent ! Vous épargnez plus de 50% de vos revenus"
    elif taux < 70:
        pts = 22
        msg = "Bien ! Taux de dépense maîtrisé"
    elif taux < 85:
        pts = 14
        msg = "Attention : taux de dépense élevé"
    else:
        pts = 5
        msg = "Critique : dépenses supérieures aux revenus"
    score += pts
    details.append({"critere": "Taux de dépense", "points": pts, "max": 30, "message": msg})

    # 2 — Respect des budgets (25 pts)
    if budgets:
        non_depasses = sum(1 for b in budgets if not b.get("depasse", False))
        ratio_budget = non_depasses / len(budgets)
        pts = round(ratio_budget * 25)
        msg = f"{non_depasses}/{len(budgets)} budgets respectés"
    else:
        pts = 10
        msg = "Aucun budget défini — créez des budgets pour améliorer votre score"
    score += pts
    details.append({"critere": "Respect des budgets", "points": pts, "max": 25, "message": msg})

    # 3 — Progression épargne (20 pts)
    if objectifs:
        avg_progress = sum(
            min((o.get("montantActuel", 0) / o.get("montantCible", 1)) * 100, 100)
            for o in objectifs
        ) / len(objectifs)
        pts = round((avg_progress / 100) * 20)
        msg = f"Progression moyenne de {avg_progress:.0f}% sur vos objectifs"
    else:
        pts = 5
        msg = "Aucun objectif d'épargne — fixez des objectifs pour progresser"
    score += pts
    details.append({"critere": "Progression épargne", "points": pts, "max": 20, "message": msg})

    # 4 — Défis complétés (15 pts)
    if defis_completes >= 5:
        pts = 15
    elif defis_completes >= 3:
        pts = 10
    elif defis_completes >= 1:
        pts = 5
    else:
        pts = 0
    msg = f"{defis_completes} défi(s) complété(s)"
    score += pts
    details.append({"critere": "Défis complétés", "points": pts, "max": 15, "message": msg})

    # 5 — Streak (10 pts)
    if streak >= 7:
        pts = 10
    elif streak >= 3:
        pts = 6
    elif streak >= 1:
        pts = 3
    else:
        pts = 0
    msg = f"Streak de {streak} jour(s) sans dépassement"
    score += pts
    details.append({"critere": "Régularité (streak)", "points": pts, "max": 10, "message": msg})

    # Niveau
    if score >= 85:
        niveau, couleur = "Excellent", "#00C48C"
    elif score >= 70:
        niveau, couleur = "Très bien", "#FF6B00"
    elif score >= 50:
        niveau, couleur = "Bien", "#FFA502"
    elif score >= 30:
        niveau, couleur = "À améliorer", "#FF4757"
    else:
        niveau, couleur = "Critique", "#CC0000"

    return {
        "score":   score,
        "niveau":  niveau,
        "couleur": couleur,
        "details": details,
        "conseils": generate_conseils(details, taux),
    }

def generate_conseils(details: list, taux: float) -> list:
    conseils = []
    for d in details:
        if d["points"] < d["max"] * 0.6:
            if d["critere"] == "Taux de dépense":
                conseils.append(f"Réduisez vos dépenses de {taux - 70:.0f}% pour atteindre un taux sain de 70%")
            elif d["critere"] == "Respect des budgets":
                conseils.append("Révisez vos plafonds de budget pour mieux les respecter")
            elif d["critere"] == "Progression épargne":
                conseils.append("Augmentez vos versements mensuels pour accélérer vos objectifs")
            elif d["critere"] == "Défis complétés":
                conseils.append("Complétez plus de défis pour améliorer votre score")
            elif d["critere"] == "Régularité (streak)":
                conseils.append("Maintenez votre budget quotidiennement pour augmenter votre streak")
    return conseils