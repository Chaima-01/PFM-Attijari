from app.services.anomalies import detect_anomalies


def _ops(montants, categorie="Santé"):
    return [{"id": i, "merchant": "Pharmacie", "category": categorie, "amount": -m, "date": f"2026-05-{i + 1:02d}"}
            for i, m in enumerate(montants)]


def test_depense_habituelle_non_signalee():
    assert detect_anomalies(_ops([20, 22, 19, 21, 23])) == []


def test_grosse_depense_signalee():
    resultat = detect_anomalies(_ops([20, 22, 19, 21, 23, 900]))
    assert len(resultat) == 1
    assert resultat[0]["id"] == 5
    assert resultat[0]["fois"] > 10
    assert 50 <= resultat[0]["indice"] <= 100


def test_revenus_ignores():
    assert detect_anomalies([{"id": 1, "category": "Revenu", "amount": 5000, "merchant": "Salaire"}]) == []


def test_route_api(client):
    r = client.post("/anomalies", json={"transactions": _ops([20, 21, 900])})
    assert r.status_code == 200
    assert len(r.json()["anomalies"]) == 1
