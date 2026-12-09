"""Tests du calcul du score financier (logique pure, sans serveur)."""
from app.services.score import calculate_score


def test_score_entre_0_et_100():
    res = calculate_score({"totalDepenses": 800, "totalRevenus": 2500})
    assert 0 <= res["score"] <= 100
    assert sum(d["max"] for d in res["details"]) == 100


def test_bon_profil_mieux_note_que_mauvais():
    bon = calculate_score({"totalDepenses": 500, "totalRevenus": 2500, "defisCompletes": 5, "streak": 10})
    mauvais = calculate_score({"totalDepenses": 2600, "totalRevenus": 2500})
    assert bon["score"] > mauvais["score"]


def test_conseils_si_points_faibles():
    res = calculate_score({"totalDepenses": 500, "totalRevenus": 2500, "defisCompletes": 0, "streak": 0})
    assert "Complétez plus de défis pour améliorer votre score" in res["conseils"]
