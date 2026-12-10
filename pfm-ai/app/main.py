"""Microservice IA de PFM Attijari : catégorisation, prévision, score, recommandations, chat."""
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.categorisation     import router as category_router
from app.api.prevision          import router as solde_router
from app.api.score              import router as score_router
from app.api.recommandations    import router as reco_router
from app.api.chat               import router as chat_router
from app.api.anomalies          import router as anomalies_router
from app.services.categorisation import train_model, MODEL_PATH


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Entraîne le modèle au premier démarrage s'il n'existe pas encore.
    if not os.path.exists(MODEL_PATH):
        print("Premier démarrage — entraînement du modèle...")
        train_model()
    print("PFM AI démarré")
    yield


app = FastAPI(
    lifespan=lifespan,
    title="PFM AI — Attijari Bank",
    description="Microservice AI pour l'application PFM",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(category_router, tags=["Catégorisation"])
app.include_router(solde_router,    tags=["Prévision"])
app.include_router(score_router,    tags=["Score"])
app.include_router(reco_router,     tags=["Recommandations"])
app.include_router(chat_router,     tags=["Chat IA"])
app.include_router(anomalies_router, tags=["Dépenses inhabituelles"])

@app.get("/")
async def root():
    return {
        "status":   "running",
        "service":  "PFM AI — Attijari Bank",
        "endpoints": [
            "POST /predict/category",
            "POST /predict/category/batch",
            "POST /predict/solde",
            "POST /score",
            "POST /recommandations",
            "POST /chat",
        ]
    }

@app.get("/health")
async def health():
    return {"status": "healthy"}