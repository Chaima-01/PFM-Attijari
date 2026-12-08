from dotenv import load_dotenv
load_dotenv()
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.category_route      import router as category_router
from routes.solde_route         import router as solde_router
from routes.score_route         import router as score_router
from routes.recommandations_route import router as reco_router
from routes.chat_route          import router as chat_router
from models.categorisation      import train_model
import os

app = FastAPI(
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

@app.on_event("startup")
async def startup():
    # Entraîne le modèle au démarrage si pas encore fait
    if not os.path.exists("models/category_model.pkl"):
        print("Premier démarrage — entraînement du modèle...")
        train_model()
    print("✅ PFM AI démarré !")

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