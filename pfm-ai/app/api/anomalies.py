from fastapi import APIRouter
from pydantic import BaseModel

from app.services.anomalies import detect_anomalies

router = APIRouter()


class AnomaliesRequest(BaseModel):
    transactions: list[dict]


@router.post("/anomalies")
def anomalies(req: AnomaliesRequest):
    """Dépenses inhabituelles parmi les opérations d'un client (Isolation Forest)."""
    return {"anomalies": detect_anomalies(req.transactions)}
