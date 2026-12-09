"""Tests des routes du microservice IA (sans appel à Groq)."""


def test_health(client):
    assert client.get("/health").json() == {"status": "healthy"}


def test_categorisation(client):
    rep = client.post("/predict/category", json={"description": "Facture STEG electricite"})
    assert rep.status_code == 200
    data = rep.json()
    assert data["category"] == "Factures"
    assert 0 <= data["confidence"] <= 100
    assert len(data["top3"]) == 3


def test_categorisation_par_lot(client):
    rep = client.post("/predict/category/batch", json={"descriptions": ["Monoprix courses", "Taxi Bolt"]})
    assert rep.status_code == 200
    assert [p["category"] for p in rep.json()["predictions"]] == ["Alimentation", "Transport"]


def test_prevision_solde(client):
    transactions = [
        {"merchant": "Salaire", "category": "Revenu", "amount": 2500, "date": "2026-06-01"},
        {"merchant": "Monoprix", "category": "Alimentation", "amount": -45.5, "date": "2026-06-05"},
        {"merchant": "STEG", "category": "Factures", "amount": -78.2, "date": "2026-06-10"},
    ]
    rep = client.post("/predict/solde", json={"transactions": transactions, "jours": 30})
    assert rep.status_code == 200
    data = rep.json()
    assert data["solde_actuel"] == 2376.3
    assert data["predictions"]


def test_prevision_sans_transactions(client):
    rep = client.post("/predict/solde", json={"transactions": []})
    assert rep.json() == {"predictions": [], "solde_actuel": 0, "solde_prevu": 0}
