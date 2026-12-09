from fastapi import APIRouter
from pydantic import BaseModel
from app.services.prevision import predict_solde

router = APIRouter()

class Transaction(BaseModel):
    id:          int   = None
    merchant:    str
    category:    str
    amount:      float
    date:        str
    description: str   = ""

class PrevisionRequest(BaseModel):
    transactions: list[Transaction]
    jours:        int = 30

@router.post("/predict/solde")
async def prevision_solde(req: PrevisionRequest):
    transactions = [t.model_dump() for t in req.transactions]
    result = predict_solde(transactions, req.jours)
    return result