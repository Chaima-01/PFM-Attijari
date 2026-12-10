"""API de l'application PFM, en Python (FastAPI), pour Vercel + Supabase.

Mêmes routes /api/* et même format JSON que le backend Spring Boot (pfm-backend/), avec en
plus la connexion des clients : chaque route de données exige un jeton (en-tête
« Authorization: Bearer <jeton> ») et ne renvoie que les données du client connecté.
Le code IA de pfm-ai/ est appelé directement (pas d'appel HTTP entre services).

En local : DATABASE_URL=... uvicorn api.index:app --port 8000
"""
import re
import sys
from datetime import date
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Body, Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from server import auth, db

# Le code IA existant (pfm-ai/) est réutilisé tel quel
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pfm-ai"))
from app.services.categorisation import load_model, predict_category  # noqa: E402
from app.services.prevision import predict_solde                       # noqa: E402
from app.services.score import calculate_score                         # noqa: E402
from app.services.anomalies import detect_anomalies                    # noqa: E402
from app.api.chat import ChatRequest, chat as chat_ia                  # noqa: E402
from app.api.recommandations import RecommandationRequest, get_recommandations  # noqa: E402

app = FastAPI(title="PFM — Attijari Bank", version="3.0.0")
app.add_middleware(CORSMiddleware, allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
                   allow_methods=["*"], allow_headers=["*"])
api = APIRouter(prefix="/api")


def introuvable(quoi):
    raise HTTPException(status_code=404, detail=f"{quoi} non trouvé")


# ══════════════════════════ Connexion ══════════════════════════

def client_connecte(authorization: Annotated[str | None, Header()] = None) -> str:
    """Identifiant du client lu dans le jeton ; 401 si absent, invalide ou expiré."""
    jeton = (authorization or "").removeprefix("Bearer ").strip()
    client_id = auth.lire_jeton(jeton) if jeton else None
    if not client_id:
        raise HTTPException(status_code=401, detail="Connexion requise")
    return client_id


Client = Annotated[str, Depends(client_connecte)]


@api.post("/auth/login")
def connexion(corps: dict = Body(...)):
    identifiant = str(corps.get("identifiant") or "").strip()
    mot_de_passe = str(corps.get("motDePasse") or "")
    if not identifiant or not mot_de_passe:
        raise HTTPException(status_code=400, detail="Identifiant et mot de passe obligatoires")
    comptes = db.comptes_par_identifiant(identifiant)
    if len(comptes) > 1:
        raise HTTPException(status_code=409, detail="Plusieurs comptes utilisent cet e-mail : "
                                                    "connectez-vous avec votre identifiant client")
    if not comptes or not auth.verifier_mot_de_passe(mot_de_passe, comptes[0].pop("motDePasse")):
        raise HTTPException(status_code=401, detail="Identifiant ou mot de passe incorrect")
    client = comptes[0]
    return {"token": auth.creer_jeton(client["clientId"]), "client": client}


@api.post("/auth/register")
def inscription(corps: dict = Body(...)):
    infos = {k: str(corps.get(k) or "").strip() for k in ("prenom", "nom", "email", "telephone", "ville")}
    mot_de_passe = str(corps.get("motDePasse") or "")
    if not infos["prenom"] or not infos["nom"] or not infos["email"]:
        raise HTTPException(status_code=400, detail="Prénom, nom et e-mail obligatoires")
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", infos["email"]) or len(infos["email"]) > 255:
        raise HTTPException(status_code=400, detail="Adresse e-mail invalide")
    if len(mot_de_passe) < 8:
        raise HTTPException(status_code=400, detail="Le mot de passe doit contenir au moins 8 caractères")
    if any(len(infos[k]) > 100 for k in ("prenom", "nom", "telephone", "ville")):
        raise HTTPException(status_code=400, detail="Champ trop long")
    if db.comptes_par_identifiant(infos["email"]):
        raise HTTPException(status_code=409, detail="Un compte existe déjà avec cet e-mail")
    client = db.creer_client({k: v or None for k, v in infos.items()}, auth.hacher_mot_de_passe(mot_de_passe))
    return {"token": auth.creer_jeton(client["clientId"]), "client": client}


@api.get("/auth/me")
def moi(client: Client):
    return db.client_par_id(client) or introuvable("Client")


# ══════════════════════════ Transactions ══════════════════════════

def transactions(client, mois=None):
    if mois:
        return db.lister("transactions", client, "date LIKE %s", (f"{mois}%",))
    return db.lister("transactions", client)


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


def dernier_mois(client):
    """Mois de l'opération la plus récente du client (YYYY-MM), sinon le mois courant."""
    ligne = db.requete("SELECT MAX(date) AS d FROM transactions WHERE client_id = %s AND LENGTH(date) >= 7",
                       (client,))
    return ligne[0]["d"][:7] if ligne and ligne[0]["d"] else date.today().strftime("%Y-%m")


@api.get("/transactions")
def get_transactions(client: Client):
    return transactions(client)


@api.get("/transactions/category/{category}")
def get_par_categorie(category: str, client: Client):
    return db.lister("transactions", client, "category = %s", (category,))


@api.get("/transactions/search")
def rechercher(merchant: str, client: Client):
    return db.lister("transactions", client, "merchant ILIKE %s", (f"%{merchant}%",))


@api.get("/transactions/depenses")
def get_depenses(client: Client):
    return db.lister("transactions", client, "amount < 0")


@api.get("/transactions/revenus")
def get_revenus(client: Client):
    return db.lister("transactions", client, "amount > 0")


@api.get("/transactions/stats")
def get_stats(client: Client, mois: str | None = None):
    txs = transactions(client, mois or None)
    stats = {"totalDepenses": total_depenses(txs), "totalRevenus": total_revenus(txs),
             "parCategorie": depenses_par_categorie(txs)}
    return {"mois": mois, **stats} if mois else stats


@api.post("/transactions")
def creer_transaction(client: Client, transaction: dict = Body(...)):
    return db.enregistrer("transactions", transaction, client)


# ══════════════════════════ Insights ══════════════════════════

@api.get("/insights")
def get_insights(client: Client):
    txs = transactions(client)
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

def budgets_avec_progression(client, mois):
    par_cat = depenses_par_categorie(transactions(client, mois))
    resultat = []
    for b in db.lister("budgets", client, "mois = %s", (mois,)):
        depense = par_cat.get(b["category"], 0.0)
        plafond = b["plafond"] or 0.0
        pct = depense / plafond * 100 if plafond > 0 else (100.0 if depense > 0 else 0.0)
        resultat.append({"id": b["id"], "category": b["category"], "plafond": plafond, "depense": depense,
                         "restant": plafond - depense, "pct": min(pct, 100), "depasse": depense > plafond,
                         "mois": b["mois"]})
    return resultat


@api.get("/budgets")
def get_budgets(client: Client):
    return db.lister("budgets", client)


@api.get("/budgets/progression/{mois}")
def get_progression(mois: str, client: Client):
    return budgets_avec_progression(client, mois)


@api.post("/budgets")
def creer_budget(client: Client, budget: dict = Body(...)):
    return db.enregistrer("budgets", budget, client)


@api.delete("/budgets/{id_}")
def supprimer_budget(id_: int, client: Client):
    db.supprimer("budgets", id_, client)


# ══════════════════════════ Objectifs ══════════════════════════

@api.get("/objectifs")
def get_objectifs(client: Client):
    return db.lister("objectifs", client)


@api.post("/objectifs")
def creer_objectif(client: Client, objectif: dict = Body(...)):
    return db.enregistrer("objectifs", objectif, client)


@api.put("/objectifs/{id_}/versement")
def versement(id_: int, client: Client, corps: dict = Body(...)):
    objectif = db.trouver("objectifs", id_, client) or introuvable("Objectif")
    montant = corps.get("montant")
    if not isinstance(montant, (int, float)):
        raise HTTPException(status_code=400, detail="Le champ « montant » (nombre) est obligatoire")
    objectif["montantActuel"] = (objectif["montantActuel"] or 0.0) + montant
    return db.enregistrer("objectifs", objectif, client)


@api.delete("/objectifs/{id_}")
def supprimer_objectif(id_: int, client: Client):
    db.supprimer("objectifs", id_, client)


# ══════════════════════════ Gamification ══════════════════════════

def defis_par_statut(client, statut):
    return db.lister("defis", client, "statut = %s", (statut,))


def badges_obtenus(client):
    return db.lister("badges", client, "obtenu = TRUE")


@api.get("/gamification")
def get_tableau_de_bord(client: Client):
    db.preparer_gamification(client)
    profil = db.lister("profil_joueur", client)[0]
    completes, obtenus = defis_par_statut(client, "COMPLETE"), badges_obtenus(client)
    points = sum(d["pointsRecompense"] or 0 for d in completes)
    niveau = "PLATINE" if points >= 1000 else "OR" if points >= 500 else "ARGENT" if points >= 200 else "BRONZE"
    profil.update(pointsTotal=points, niveau=niveau, defisCompletes=len(completes), badgesObtenus=len(obtenus))
    profil = db.enregistrer("profil_joueur", profil, client)
    return {"profil": profil, "defis": db.lister("defis", client), "badges": db.lister("badges", client),
            "defisEnCours": len(defis_par_statut(client, "EN_COURS")), "defisCompletes": len(completes),
            "badgesObtenus": len(obtenus)}


@api.get("/gamification/defis")
def get_defis(client: Client):
    db.preparer_gamification(client)
    return db.lister("defis", client)


# Les points dépendent de la difficulté choisie, jamais d'un nombre saisi par le client :
# sinon un défi « +1000 pts » créé puis validé ferait passer directement au niveau PLATINE.
POINTS_DIFFICULTE = {"FACILE": 50, "MOYEN": 100, "DIFFICILE": 200}
TYPES_DEFI = {"BUDGET", "EPARGNE", "STREAK"}


def defi_valide(corps):
    titre = str(corps.get("titre") or "").strip()
    if not titre or len(titre) > 100:
        raise HTTPException(status_code=400, detail="Titre obligatoire (100 caractères maximum)")
    description = str(corps.get("description") or "").strip()[:255]
    if corps.get("type") not in TYPES_DEFI:
        raise HTTPException(status_code=400, detail="Type de défi invalide")
    if corps.get("difficulte") not in POINTS_DIFFICULTE:
        raise HTTPException(status_code=400, detail="Difficulté invalide")
    echeance = str(corps.get("dateEcheance") or "")
    try:
        date.fromisoformat(echeance)
    except ValueError:
        raise HTTPException(status_code=400, detail="Date d'échéance invalide (AAAA-MM-JJ)") from None
    return {"titre": titre, "description": description, "type": corps["type"],
            "icone": str(corps.get("icone") or "trophy-outline")[:50],
            "pointsRecompense": POINTS_DIFFICULTE[corps["difficulte"]], "dateEcheance": echeance}


@api.post("/gamification/defis")
def creer_defi(client: Client, corps: dict = Body(...)):
    defi = defi_valide(corps)
    return db.enregistrer("defis", {**defi, "statut": "EN_COURS", "objectifValeur": 1.0, "valeurActuelle": 0.0}, client)


@api.put("/gamification/defis/{id_}")
def modifier_defi(id_: int, client: Client, corps: dict = Body(...)):
    defi = db.trouver("defis", id_, client) or introuvable("Défi")
    if defi["statut"] == "COMPLETE":
        raise HTTPException(status_code=409, detail="Un défi complété ne peut plus être modifié")
    return db.enregistrer("defis", {**defi, **defi_valide(corps)}, client)


@api.delete("/gamification/defis/{id_}")
def supprimer_defi(id_: int, client: Client):
    db.supprimer("defis", id_, client)


@api.put("/gamification/defis/{id_}/completer")
def completer_defi(id_: int, client: Client):
    defi = db.trouver("defis", id_, client) or introuvable("Défi")
    defi["statut"] = "COMPLETE"
    return db.enregistrer("defis", defi, client)


@api.get("/gamification/badges")
def get_badges(client: Client):
    db.preparer_gamification(client)
    return db.lister("badges", client)


@api.put("/gamification/badges/{id_}/obtenir")
def obtenir_badge(id_: int, client: Client):
    badge = db.trouver("badges", id_, client) or introuvable("Badge")
    badge.update(obtenu=True, dateObtention=date.today().isoformat())
    return db.enregistrer("badges", badge, client)


# ══════════════════════════ IA ══════════════════════════

_modele = None


def objectifs_pour_ia(client):
    return [{"nom": o["nom"], "montantCible": o["montantCible"] or 0.0, "montantActuel": o["montantActuel"] or 0.0,
             "dateEcheance": o["dateEcheance"]} for o in db.lister("objectifs", client)]


def streak(client):
    profils = db.lister("profil_joueur", client)
    return (profils[0]["streak"] or 0) if profils else 0


def score(client, mois):
    txs = transactions(client, mois)
    resultat = calculate_score({
        "totalDepenses": total_depenses(txs), "totalRevenus": total_revenus(txs),
        "budgets": budgets_avec_progression(client, mois), "objectifs": objectifs_pour_ia(client),
        "defisCompletes": len(defis_par_statut(client, "COMPLETE")), "streak": streak(client),
    })
    return {**resultat, "mois": mois}


@api.post("/ai/category")
def predire_categorie(client: Client, corps: dict = Body(...)):
    global _modele
    description = corps.get("description")
    if not description:
        raise HTTPException(status_code=400, detail="Le champ « description » est obligatoire")
    if _modele is None:
        _modele = load_model()
    return predict_category(description, _modele)


@api.get("/ai/solde")
def predire_solde(client: Client, jours: int = 30):
    txs = [{**t, "description": t["description"] or ""} for t in transactions(client)]
    return predict_solde(txs, jours)


@api.get("/ai/anomalies")
def get_anomalies(client: Client):
    """Dépenses inhabituelles du client (modèle Isolation Forest de pfm-ai)."""
    return detect_anomalies(transactions(client))


@api.get("/ai/score")
def get_score(client: Client, mois: str | None = None):
    return score(client, mois or dernier_mois(client))


@api.get("/ai/recommandations")
async def get_recos(client: Client, mois: str | None = None):
    m = mois or dernier_mois(client)
    txs = transactions(client, m)
    req = RecommandationRequest(totalDepenses=total_depenses(txs), totalRevenus=total_revenus(txs),
                                parCategorie=depenses_par_categorie(txs), budgets=budgets_avec_progression(client, m),
                                objectifs=objectifs_pour_ia(client), score=score(client, m)["score"])
    return await get_recommandations(req)


@api.post("/ai/chat")
async def chat(client: Client, corps: dict = Body(...)):
    m = corps.get("mois") or dernier_mois(client)
    txs = transactions(client, m)
    req = ChatRequest(
        message=corps.get("message") or "",
        history=corps.get("history") or [],
        transactions=[{"merchant": t["merchant"], "amount": t["amount"], "date": t["date"],
                       "category": t["category"]} for t in txs],
        stats={"totalDepenses": total_depenses(txs), "totalRevenus": total_revenus(txs),
               "parCategorie": depenses_par_categorie(txs)},
        budgets=budgets_avec_progression(client, m),
        objectifs=objectifs_pour_ia(client),
    )
    return await chat_ia(req)


@api.get("/health")
def sante():
    db.requete("SELECT 1")
    return {"status": "healthy"}


app.include_router(api)
