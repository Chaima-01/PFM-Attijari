from fastapi import APIRouter
from pydantic import BaseModel
from app.services.score import calculate_score

router = APIRouter()

class ScoreRequest(BaseModel):
    totalDepenses:  float
    totalRevenus:   float
    budgets:        list   = []
    objectifs:      list   = []
    defisCompletes: int    = 0
    streak:         int    = 0

@router.post("/score")
async def get_score(req: ScoreRequest):
    result = calculate_score(req.model_dump())
    return result