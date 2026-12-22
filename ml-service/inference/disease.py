"""Disease prediction.

With trained weights (models/disease_effnet_b0.pt + models/disease_labels.json, produced by
training/train_disease.py) and torch installed, runs EfficientNet-B0.
Without them it runs a clearly-labelled demo heuristic so the app can be shown end to end.
"""
from __future__ import annotations

import hashlib
import json
import time
from pathlib import Path

import numpy as np
from PIL import Image

from preprocessing.image_quality import Quality
from inference.explain import compute_cam, explain
from inference.treatments import DISEASES, HEALTHY_SUFFIX, PLANTVILLAGE_MAP, SOURCE, for_crop

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"
WEIGHTS = MODEL_DIR / "disease_effnet_b0.pt"
LABELS = MODEL_DIR / "disease_labels.json"

CENTROIDS = MODEL_DIR / "disease_centroids.npy"

# Below this confidence the app says "not sure" instead of naming a disease (blueprint rule).
UNCERTAIN_BELOW = 0.60
# The trained model is very sure of itself (temperature < 1), so it gets a stricter bar.
MODEL_UNCERTAIN_BELOW = 0.90
# Cosine similarity to the nearest class average. Measured on held-out PlantVillage photos vs
# non-leaf photos: 0.33 flagged 1.5% of real leaves and 91% of non-leaf photos on its own
# (97% together with the 0.90 confidence bar). Re-check once field photos are available.
LEAF_SIMILARITY_MIN = 0.33

_model = None
_labels: list[str] = []
_temperature = 1.0
_centroids: np.ndarray | None = None


def _load():
    global _model, _labels, _temperature, _centroids
    if _model is not None or not WEIGHTS.exists() or not LABELS.exists():
        return _model
    try:
        import torch
        from torchvision.models import efficientnet_b0
    except ImportError:
        return None
    meta = json.loads(LABELS.read_text())
    _labels = meta["labels"]
    _temperature = float(meta.get("temperature", 1.0))
    net = efficientnet_b0()
    net.classifier[1] = torch.nn.Linear(net.classifier[1].in_features, len(_labels))
    net.load_state_dict(torch.load(WEIGHTS, map_location="cpu"))
    net.eval()
    _model = net
    if CENTROIDS.exists():
        c = np.load(CENTROIDS)
        if c.shape[0] == len(_labels):
            _centroids = c
    return _model


def model_status() -> str:
    return "efficientnet_b0" if _load() is not None else "demo-heuristic (no trained weights)"


def _embed_and_probs(img: Image.Image) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Unit-length embedding (before the classifier), calibrated class probabilities, and the
    Grad-CAM map for the top class, all from one forward pass plus one backward pass."""
    import torch
    from torchvision import transforms

    tf = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    with torch.enable_grad():
        feats = _model.features(tf(img).unsqueeze(0))
        feats.retain_grad()
        pooled = _model.avgpool(feats).flatten(1)
        logits = _model.classifier(pooled)[0]
        top = int(logits.argmax())
        _model.zero_grad(set_to_none=True)
        logits[top].backward()
    cam = compute_cam(feats, feats.grad)
    _model.zero_grad(set_to_none=True)  # weight gradients are not needed after this
    probs = torch.softmax(logits.detach() / _temperature, 0).numpy()
    emb = pooled[0].detach().double().numpy()
    return emb / (np.linalg.norm(emb) + 1e-12), probs, cam


def _predict_torch(img: Image.Image) -> tuple[list[tuple[str, float]], float | None, np.ndarray]:
    emb, probs, cam = _embed_and_probs(img)
    similarity = float((_centroids @ emb).max()) if _centroids is not None else None
    order = np.argsort(-probs)
    return [(_labels[i], float(probs[i])) for i in order[:5]], similarity, cam


def _label_crop(label: str) -> str:
    return label.split("___")[0].split("_(")[0].split(",")[0].lower()


def _predict_demo(data: bytes, crop: str, q: Quality) -> list[tuple[str, float]]:
    """Deterministic stand-in: same photo → same answer. Not a real classifier."""
    options = [k for k, _ in for_crop(crop)] or list(DISEASES)
    seed = int(hashlib.sha256(data).hexdigest()[:8], 16)
    top = options[seed % len(options)]
    # More yellow/brown tissue → more confident something is wrong.
    conf = 0.55 + min(q.lesion_ratio, 0.5) * 0.66  # capped at 0.88: it is not a real model
    rest = [k for k in options if k != top]
    out = [(top, conf)] + [(k, (1 - conf) / max(len(rest), 1)) for k in rest]
    return out


def _entry(label: str) -> tuple[str | None, dict | None]:
    key = PLANTVILLAGE_MAP.get(label, label)
    return key, DISEASES.get(key)


def predict(data: bytes, img: Image.Image, crop: str, q: Quality) -> dict:
    use_model = _load() is not None
    similarity = None
    cam = None
    if use_model:
        ranked, similarity, cam = _predict_torch(img)
    else:
        ranked = _predict_demo(data, crop, q)
    top_label, conf = ranked[0]

    # Why the app is not naming a disease, first reason wins.
    reason = None
    if not q.ok:
        conf = min(conf, 0.45)  # never confident on a bad photo
        reason = "bad_photo"
    if top_label.lower() == "unknown":
        reason = reason or "not_a_leaf"
    if use_model:
        known_crops = {_label_crop(lbl) for lbl in _labels}
        if crop and crop.lower() not in known_crops:
            reason = reason or "crop_not_supported"
        elif crop and _label_crop(top_label) != crop.lower():
            reason = reason or "crop_mismatch"
        if similarity is not None and similarity < LEAF_SIMILARITY_MIN:
            reason = reason or "not_a_leaf"
        if conf < MODEL_UNCERTAIN_BELOW:
            reason = reason or "low_confidence"
    elif conf < UNCERTAIN_BELOW:
        reason = reason or "low_confidence"
    uncertain = reason is not None
    healthy = top_label.endswith(HEALTHY_SUFFIX)

    key, info = _entry(top_label)
    alternatives = []
    for label, p in ranked[1:4]:
        _, alt = _entry(label)
        alternatives.append({"name": alt["name"] if alt else label.replace("___", " — ").replace("_", " "),
                             "hi": alt["hi"] if alt else None, "confidence": round(p, 2)})

    result = {
        "id": f"scan_{int(time.time() * 1000)}",
        "crop": crop,
        "confidence": round(conf, 2),
        "uncertain": uncertain,
        "uncertainReason": reason,
        "leafSimilarity": round(similarity, 3) if similarity is not None else None,
        "healthy": healthy and not uncertain,
        "disease": None, "diseaseHi": None, "pathogen": None,
        "alternatives": alternatives,
        "quality": q.as_dict(),
        "model": model_status(),
        "source": SOURCE,
        # Grad-CAM heatmap of the top class. Only a real model has one; the demo heuristic does not.
        # Left out for non-leaf photos, where "what the model looked at" means nothing.
        "explanation": explain(img, cam, top_label)
        if cam is not None and reason not in ("not_a_leaf", "bad_photo") else None,
    }
    if uncertain or healthy:
        return result

    if info:
        result.update(disease=info["name"], diseaseHi=info["hi"], pathogen=info["pathogen"],
                      symptoms=info["symptoms"], steps=info["steps"])
    else:
        # Model knows the class but there is no reviewed guidance for it yet.
        result.update(disease=top_label.replace("___", " — ").replace("_", " "),
                      steps={"en": ["No verified treatment guidance for this disease yet. Contact your nearest KVK or call 1800-180-1551."],
                             "hi": ["इस रोग के लिए अभी सत्यापित उपचार जानकारी नहीं है। नज़दीकी KVK से संपर्क करें या 1800-180-1551 पर कॉल करें।"]})
    return result
