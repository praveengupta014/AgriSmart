"""Crop recommendation (blueprint Model 2).

Uses models/crop_model.joblib (from training/train_crop.py) when present; otherwise a
distance-to-crop-profile heuristic built from the dataset's per-crop means.
Either way the output is a suitability score, never a yield guarantee.
"""
from __future__ import annotations

import math
from pathlib import Path

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
SCALE = {"N": 37, "P": 33, "K": 50, "temperature": 5, "humidity": 22, "ph": 0.77, "rainfall": 55}
LABELS = {
    "N": ("Nitrogen", "नाइट्रोजन"), "P": ("Phosphorus", "फ़ॉस्फ़ोरस"), "K": ("Potassium", "पोटाश"),
    "temperature": ("Temperature", "तापमान"), "humidity": ("Humidity", "नमी"),
    "ph": ("Soil pH", "मिट्टी pH"), "rainfall": ("Rainfall", "बारिश"),
}

# Per-crop feature means from the public Crop Recommendation dataset.
PROFILES = {
    "rice":        ("धान",     80, 48, 40, 23.7, 82, 6.4, 236),
    "maize":       ("मक्का",   78, 48, 20, 22.4, 65, 6.2, 85),
    "chickpea":    ("चना",     40, 68, 80, 18.9, 17, 7.3, 80),
    "kidneybeans": ("राजमा",   21, 67, 20, 20.1, 22, 5.7, 106),
    "pigeonpeas":  ("अरहर",    21, 68, 20, 27.7, 48, 5.8, 149),
    "mothbeans":   ("मोठ",     21, 48, 20, 28.2, 53, 6.8, 51),
    "mungbean":    ("मूंग",     21, 47, 20, 28.5, 85, 6.7, 48),
    "blackgram":   ("उड़द",     40, 67, 19, 30.0, 65, 7.1, 68),
    "lentil":      ("मसूर",    19, 68, 19, 24.5, 65, 6.9, 46),
    "pomegranate": ("अनार",    19, 19, 40, 21.8, 90, 6.4, 107),
    "banana":      ("केला",    100, 82, 50, 27.4, 80, 6.0, 105),
    "mango":       ("आम",      20, 27, 30, 31.2, 50, 5.8, 95),
    "grapes":      ("अंगूर",    23, 133, 200, 23.8, 82, 6.0, 70),
    "watermelon":  ("तरबूज़",   99, 17, 50, 25.6, 85, 6.5, 51),
    "muskmelon":   ("ख़रबूज़ा",  100, 18, 50, 28.7, 92, 6.4, 25),
    "orange":      ("संतरा",    20, 17, 10, 22.8, 92, 7.0, 110),
    "papaya":      ("पपीता",    50, 59, 50, 33.7, 92, 6.7, 143),
    "coconut":     ("नारियल",   22, 17, 31, 27.4, 95, 6.0, 176),
    "cotton":      ("कपास",    118, 46, 20, 24.0, 80, 6.9, 80),
    "jute":        ("जूट",      78, 47, 40, 25.0, 80, 6.7, 175),
    "coffee":      ("कॉफ़ी",    101, 29, 30, 25.5, 59, 6.8, 158),
}
PROFILES = {k: {"hi": v[0], **dict(zip(FEATURES, v[1:]))} for k, v in PROFILES.items()}

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "crop_model.joblib"
_bundle = None


def _load():
    global _bundle
    if _bundle is None and MODEL_PATH.exists():
        import joblib
        _bundle = joblib.load(MODEL_PATH)  # {"model": estimator, "classes": [...], "name": "..."}
    return _bundle


def model_status() -> str:
    b = _load()
    return b["name"] if b else "demo-distance-v1"


def _explain(crop: str, x: dict) -> tuple[list, list]:
    p = PROFILES.get(crop)
    if not p:
        return [], []
    diffs = sorted(((f, (x[f] - p[f]) / SCALE[f]) for f in FEATURES), key=lambda d: abs(d[1]))
    matches = [{"feature": f, "en": LABELS[f][0], "hi": LABELS[f][1]} for f, _ in diffs[:3]]
    gaps = [{"feature": f, "en": LABELS[f][0], "hi": LABELS[f][1],
             "direction": "high" if z > 0 else "low", "ideal": p[f]}
            for f, z in diffs if abs(z) > 1]
    return matches, gaps


def _scores_heuristic(x: dict) -> list[tuple[str, float]]:
    d2 = {c: sum(((x[f] - p[f]) / SCALE[f]) ** 2 for f in FEATURES) for c, p in PROFILES.items()}
    lo = min(d2.values())
    w = {c: math.exp(-(d - lo) / 2) for c, d in d2.items()}
    tot = sum(w.values())
    return sorted(((c, v / tot) for c, v in w.items()), key=lambda t: -t[1])


def recommend(x: dict) -> dict:
    b = _load()
    if b:
        import pandas as pd
        probs = b["model"].predict_proba(pd.DataFrame([x], columns=FEATURES))[0]
        scored = sorted(zip(b["classes"], probs), key=lambda t: -t[1])
    else:
        scored = _scores_heuristic(x)

    recs = []
    for crop, score in scored[:3]:
        matches, gaps = _explain(crop, x)
        recs.append({
            "crop": crop,
            "nameHi": PROFILES.get(crop, {}).get("hi"),
            "suitability": round(float(score) * 100),
            "matches": matches,
            "gaps": gaps,
        })
    return {
        "model": model_status(),
        "recommendations": recs,
        "input": x,
        "note": "Suitability score, not a yield guarantee. Check seed variety and local KVK advice.",
    }
