"""API de l'application PFM, en Python (FastAPI), pour Vercel + Supabase.

Elle remplace le backend Spring Boot (pfm-backend/) avec les mêmes routes /api/* et le
même format JSON, et appelle directement le code IA de pfm-ai/ (plus d'appel HTTP entre
les deux services).

En local : DATABASE_URL=... uvicorn api.index:app --port 8000
"""
import sys
from datetime import date
from pathlib import Path

from fastapi import APIRouter, Body, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from server import db

# Le code IA existant (pfm-ai/) est réutilisé tel quel
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pfm-ai"))
from app.services.categorisation import load_model, predict_category  # noqa: E402
from app.services.prevision import predict_solde                       # noqa: E402
from app.services.score import calculate_score                         # noqa: E402
from app.api.chat import ChatRequest, chat as chat_ia                # noqa: E402
from app.api.recommandations import RecommandationRequest, get_recommandations  # noqa: E402

app = FastAPI(title="PFM — Attijari Bank", version="2.0.0")
app.add_middleware(CORSMiddleware, allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
                   allow_methods=["*"], allow_headers=["*"])
api = APIRouter(prefix="/api")


def introuvable(quoi):
    raise HTTPException(status_code=404, detail=f"{quoi} non trouvé")


# ══════════════════════════ Transactions ══════════════════════════

def transactions(mois=None):
    if mois:
        return db.lister("transactions", "WHERE date LIKE %s", (f"{mois}%",))
    return db.lister("transactions")


def total_depenses(txs):
    return sum(abs(t["amount"]) for t in txs if t["amount"] is not None and t["amount"] < 0)


def total_revenus(txs):
    return sum(t["amount"] for t in txs if t["amount"] is not None and t["amount"] > 0)


def depenses_par_categorie(txs):
    res = {}
    for t in txs:
        if t["amount"] is not None and t["amount"] < 0 and t["category"] is not None:
            res[t["category"]] = res.get(t["category"], 0.0) + abs(t["amount"])
    return res


def dernier_mois():
    """Mois de la transaction la plus récente (YYYY-MM), sinon le mois courant."""
    ligne = db.requete("SELECT MAX(date) AS d FROM transactions WHERE LENGTH(date) >= 7")
    return ligne[0]["d"][:7] if ligne and ligne[0]["d"] else date.today().strftime("%Y-%m")


@api.get("/transactions")
def get_transactions():
    return transactions()


@api.get("/transactions/category/{category}")
def get_par_categorie(category: str):
    return db.lister("transactions", "WHERE category = %s", (category,))


@api.get("/transactions/search")
def rechercher(merchant: str):
    return db.lister("transactions", "WHERE merchant ILIKE %s", (f"%{merchant}%",))


@api.get("/transactions/depenses")
def get_depenses():
    return db.lister("transactions", "WHERE amount < 0")


@api.get("/transactions/revenus")
def get_revenus():
    return db.lister("transactions", "WHERE amount > 0")


@api.get("/transactions/stats")
def get_stats(mois: str | None = None):
    txs = transactions(mois or None)
    stats = {"totalDepenses": total_depenses(txs), "totalRevenus": total_revenus(txs),
             "parCategorie": depenses_par_categorie(txs)}
    return {"mois": mois, **stats} if mois else stats


@api.post("/transactions")
def creer_transaction(transaction: dict = Body(...)):
    return db.enregistrer("transactions", transaction)


# ══════════════════════════ Insights ══════════════════════════

@api.get("/insights")
def get_insights():
    txs = transactions()
    depenses, revenus = total_depenses(txs), total_revenus(txs)
    comptes = {}
    for t in txs:
        if t["category"] is not None:
            comptes[t["category"]] = comptes.get(t["category"], 0) + 1
    top = {"type": "top-category"}
    if comptes:
        categorie = max(comptes, key=comptes.get)
        top.update(category=categorie, count=comptes[categorie])
    return [{"type": "summary", "transactions": len(txs), "depenses": depenses, "revenus": revenus,
             "balance": revenus - depenses}, top]


# ══════════════════════════ Budgets ══════════════════════════

def budgets_avec_progression(mois):
    par_cat = depenses_par_categorie(transactions(mois))
    resultat = []
    for b in db.lister("budgets", "WHERE mois = %s", (mois,)):
        depense = par_cat.get(b["category"], 0.0)
        plafond = b["plafond"] or 0.0
        pct = depense / plafond * 100 if plafond > 0 else (100.0 if depense > 0 else 0.0)
        resultat.append({"id": b["id"], "category": b["category"], "plafond": plafond, "depense": depense,
                         "restant": plafond - depense, "pct": min(pct, 100), "depasse": depense > plafond,
                         "mois": b["mois"]})
    return resultat


@api.get("/budgets")
def get_budgets():
    return db.lister("budgets")


@api.get("/budgets/progression/{mois}")
def get_progression(mois: str):
    return budgets_avec_progression(mois)


@api.post("/budgets")
def creer_budget(budget: dict = Body(...)):
    return db.enregistrer("budgets", budget)


@api.delete("/budgets/{id_}")
def supprimer_budget(id_: int):
    db.supprimer("budgets", id_)


# ══════════════════════════ Objectifs ══════════════════════════

@api.get("/objectifs")
def get_objectifs():
    return db.lister("objectifs")


@api.post("/objectifs")
def creer_objectif(objectif: dict = Body(...)):
    return db.enregistrer("objectifs", objectif)


@api.put("/objectifs/{id_}/versement")
def versement(id_: int, corps: dict = Body(...)):
    objectif = db.trouver("objectifs", id_) or introuvable("Objectif")
    montant = corps.get("montant")
    if not isinstance(montant, (int, float)):
        raise HTTPException(status_code=400, detail="Le champ « montant » (nombre) est obligatoire")
    objectif["montantActuel"] = (objectif["montantActuel"] or 0.0) + montant
    return db.enregistrer("objectifs", objectif)


@api.delete("/objectifs/{id_}")
def supprimer_objectif(id_: int):
    db.supprimer("objectifs", id_)


# ══════════════════════════ Gamification ══════════════════════════

def defis_par_statut(statut):
    return db.lister("defis", "WHERE statut = %s", (statut,))


def badges_obtenus():
    return db.lister("badges", "WHERE obtenu = TRUE")


@api.get("/gamification")
def get_tableau_de_bord():
    profils = db.lister("profil_joueur")
    profil = profils[0] if profils else {"id": None, "pointsTotal": 0, "niveau": "BRONZE", "streak": 0,
                                         "defisCompletes": 0, "badgesObtenus": 0}
    completes, obtenus = defis_par_statut("COMPLETE"), badges_obtenus()
    points = sum(d["pointsRecompense"] or 0 for d in completes)
    niveau = "PLATINE" if points >= 1000 else "OR" if points >= 500 else "ARGENT" if points >= 200 else "BRONZE"
    profil.update(pointsTotal=points, niveau=niveau, defisCompletes=len(completes), badgesObtenus=len(obtenus))
    if profil["id"] is not None:
        profil = db.enregistrer("profil_joueur", profil)
    return {"profil": profil, "defis": db.lister("defis"), "badges": db.lister("badges"),
            "defisEnCours": len(defis_par_statut("EN_COURS")), "defisCompletes": len(completes),
            "badgesObtenus": len(obtenus)}


@api.get("/gamification/defis")
def get_defis():
    return db.lister("defis")


@api.put("/gamification/defis/{id_}/completer")
def completer_defi(id_: int):
    defi = db.trouver("defis", id_) or introuvable("Défi")
    defi["statut"] = "COMPLETE"
    return db.enregistrer("defis", defi)


@api.get("/gamification/badges")
def get_badges():
    return db.lister("badges")


@api.put("/gamification/badges/{id_}/obtenir")
def obtenir_badge(id_: int):
    badge = db.trouver("badges", id_) or introuvable("Badge")
    badge.update(obtenu=True, dateObtention=date.today().isoformat())
    return db.enregistrer("badges", badge)


# ══════════════════════════ IA ══════════════════════════

_modele = None


def objectifs_pour_ia():
    return [{"nom": o["nom"], "montantCible": o["montantCible"] or 0.0, "montantActuel": o["montantActuel"] or 0.0,
             "dateEcheance": o["dateEcheance"]} for o in db.lister("objectifs")]


def streak():
    profils = db.lister("profil_joueur")
    return (profils[0]["streak"] or 0) if profils else 0


def score(mois):
    txs = transactions(mois)
    resultat = calculate_score({
        "totalDepenses": total_depenses(txs), "totalRevenus": total_revenus(txs),
        "budgets": budgets_avec_progression(mois), "objectifs": objectifs_pour_ia(),
        "defisCompletes": len(defis_par_statut("COMPLETE")), "streak": streak(),
    })
    return {**resultat, "mois": mois}


@api.post("/ai/category")
def predire_categorie(corps: dict = Body(...)):
    global _modele
    description = corps.get("description")
    if not description:
        raise HTTPException(status_code=400, detail="Le champ « description » est obligatoire")
    if _modele is None:
        _modele = load_model()
    return predict_category(description, _modele)


@api.get("/ai/solde")
def predire_solde(jours: int = 30):
    txs = [{**t, "description": t["description"] or ""} for t in transactions()]
    return predict_solde(txs, jours)


@api.get("/ai/score")
def get_score(mois: str | None = None):
    return score(mois or dernier_mois())


@api.get("/ai/recommandations")
async def get_recos(mois: str | None = None):
    m = mois or dernier_mois()
    txs = transactions(m)
    req = RecommandationRequest(totalDepenses=total_depenses(txs), totalRevenus=total_revenus(txs),
                                parCategorie=depenses_par_categorie(txs), budgets=budgets_avec_progression(m),
                                objectifs=objectifs_pour_ia(), score=score(m)["score"])
    return await get_recommandations(req)


@api.post("/ai/chat")
async def chat(corps: dict = Body(...)):
    m = corps.get("mois") or dernier_mois()
    txs = transactions(m)
    req = ChatRequest(
        message=corps.get("message") or "",
        history=corps.get("history") or [],
        transactions=[{"merchant": t["merchant"], "amount": t["amount"], "date": t["date"],
                       "category": t["category"]} for t in txs],
        stats={"totalDepenses": total_depenses(txs), "totalRevenus": total_revenus(txs),
               "parCategorie": depenses_par_categorie(txs)},
        budgets=budgets_avec_progression(m),
        objectifs=objectifs_pour_ia(),
    )
    return await chat_ia(req)


@api.get("/health")
def sante():
    db.requete("SELECT 1")
    return {"status": "healthy"}


app.include_router(api)
