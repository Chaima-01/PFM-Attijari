from fastapi import APIRouter
from pydantic import BaseModel
from models.categorisation import predict_category, load_model

router = APIRouter()
model  = None

@router.on_event("startup")
async def startup():
    global model
    model = load_model()

class PredictRequest(BaseModel):
    description: str

class BatchRequest(BaseModel):
    descriptions: list[str]

@router.post("/predict/category")
async def predict(req: PredictRequest):
    global model
    if model is None:
        model = load_model()
    result = predict_category(req.description, model)
    return result

@router.post("/predict/category/batch")
async def predict_batch(req: BatchRequest):
    global model
    if model is None:
        model = load_model()
    results = [predict_category(d, model) for d in req.descriptions]
    return {"predictions": results}