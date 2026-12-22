"""AgriSmart AI — ML inference service (FastAPI).

Called by the Node backend (backend/src/services/mlService.js). Run locally:
    uvicorn app:app --port 8000 --reload
"""
from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from inference import crop as crop_model
from inference import disease as disease_model
from inference import irrigation as irrigation_model
from preprocessing.image_quality import check_quality, load_image
from rag import store as rag_store

MAX_BYTES = 8 * 1024 * 1024
ALLOWED = {"image/jpeg", "image/png", "image/webp"}

app = FastAPI(title="AgriSmart AI ML service", version="0.1.0")


@app.get("/health")
def health():
    return {"ok": True, "disease": disease_model.model_status(),
            "crop": crop_model.model_status(), "irrigation": "rules-v1", "rag": rag_store.status()}


@app.post("/predict/disease")
async def predict_disease(image: UploadFile = File(...), crop: str = Form("tomato")):
    if image.content_type not in ALLOWED:
        raise HTTPException(415, "Upload a JPEG, PNG or WebP photo")
    data = await image.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image larger than 8 MB")
    try:
        img = load_image(data)
    except Exception:
        raise HTTPException(400, "Could not read the image")
    q = check_quality(img)
    return disease_model.predict(data, img, crop.lower().strip(), q)


class CropInput(BaseModel):
    N: float = Field(ge=0, le=200)
    P: float = Field(ge=0, le=200)
    K: float = Field(ge=0, le=300)
    temperature: float = Field(ge=-10, le=55)
    humidity: float = Field(ge=0, le=100)
    ph: float = Field(ge=3, le=10)
    rainfall: float = Field(ge=0, le=500)


@app.post("/predict/crop")
def predict_crop(body: CropInput):
    return crop_model.recommend(body.model_dump() if hasattr(body, "model_dump") else body.dict())


class IrrigationInput(BaseModel):
    moisture: float = Field(ge=0, le=100)
    temperature: float = Field(ge=-10, le=55)
    humidity: float = Field(ge=0, le=100)
    rainForecast: float = Field(0, ge=0, le=500)
    crop: str = "wheat"
    stage: Literal["initial", "vegetative", "flowering", "maturity"] = "vegetative"
    soil: Literal["sandy", "loamy", "clay", "black"] = "loamy"


@app.post("/predict/irrigation")
def predict_irrigation(body: IrrigationInput):
    return irrigation_model.predict(body.moisture, body.temperature, body.humidity,
                                    body.rainForecast, body.crop, body.stage, body.soil)


class RagQuery(BaseModel):
    query: str = Field(min_length=2, max_length=1000)
    k: int = Field(5, ge=1, le=20)
    minScore: float = Field(0.0, ge=0, le=1)


@app.post("/rag/search")
def rag_search(body: RagQuery):
    """Vector search over the indexed ICAR / KVK documents (pgvector)."""
    if not rag_store.database_url():
        raise HTTPException(503, "Knowledge base not configured (DATABASE_URL)")
    try:
        hits = rag_store.search(body.query, body.k, body.minScore)
    except Exception as e:
        raise HTTPException(503, f"Knowledge base unavailable: {type(e).__name__}")
    return {"query": body.query, "hits": hits, "embedModel": rag_store.EMBED_MODEL}
