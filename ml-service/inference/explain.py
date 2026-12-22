"""Grad-CAM: which part of the leaf the disease model based its decision on.

Selvaraju et al., "Grad-CAM: Visual Explanations from Deep Networks via Gradient-based
Localization" (ICCV 2017). For the predicted class c and the last convolutional feature maps
A^k (EfficientNet-B0: 1280 maps of 7x7 for a 224x224 input):

    weight_k = mean over (i, j) of d logit_c / d A^k_ij
    cam      = ReLU( sum_k weight_k * A^k )

The 7x7 map is scaled up to the part of the photo the model actually saw (the same
Resize(256) + CenterCrop(224) as inference), coloured and laid over that part of the photo.
"""
from __future__ import annotations

import base64
import io

import numpy as np
from PIL import Image, ImageFilter

from preprocessing.image_quality import _hsv

DISPLAY = 448  # side of the returned overlay, in pixels
HOT = 0.5      # cam value from which a pixel counts as "where the model looked"

# Jet colour map: blue (ignored) → cyan → yellow → red (decided by).
_STOPS = np.array([0.0, 0.125, 0.375, 0.625, 0.875, 1.0])
_COLOURS = np.array([(0, 0, 143), (0, 0, 255), (0, 255, 255), (255, 255, 0), (255, 0, 0), (128, 0, 0)], float)


def compute_cam(feats, grads) -> np.ndarray:
    """feats, grads: torch tensors of shape (1, K, h, w). Returns an (h, w) map in [0, 1]."""
    weights = grads.mean(dim=(2, 3), keepdim=True)
    cam = (weights * feats).sum(dim=1)[0].clamp(min=0).detach().double().numpy()
    peak = cam.max()
    return cam / peak if peak > 0 else cam


def model_view(img: Image.Image) -> Image.Image:
    """The square of the photo the model sees after Resize(256) + CenterCrop(224)."""
    w, h = img.size
    side = min(w, h) * 224 / 256
    left, top = (w - side) / 2, (h - side) / 2
    return img.crop((round(left), round(top), round(left + side), round(top + side))).resize(
        (DISPLAY, DISPLAY), Image.LANCZOS)


def _upsample(cam: np.ndarray) -> np.ndarray:
    m = Image.fromarray((cam * 255).astype(np.uint8), "L").resize((DISPLAY, DISPLAY), Image.BICUBIC)
    m = m.filter(ImageFilter.GaussianBlur(DISPLAY / 64))
    arr = np.asarray(m, np.float32) / 255.0
    return arr / arr.max() if arr.max() > 0 else arr


def _colourise(cam: np.ndarray) -> np.ndarray:
    return np.stack([np.interp(cam, _STOPS, _COLOURS[:, c]) for c in range(3)], -1)


def _data_url(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=82, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def explain(img: Image.Image, cam: np.ndarray, label: str) -> dict:
    """Heatmap overlay plus a number that says whether the explanation is believable."""
    view = model_view(img)
    heat = _upsample(cam)
    base = np.asarray(view, np.float32)
    alpha = (0.2 + 0.45 * heat)[..., None]  # cool areas stay mostly visible
    overlay = Image.fromarray((base * (1 - alpha) + _colourise(heat) * alpha).clip(0, 255).astype(np.uint8))

    hot = heat >= HOT
    h, s, v = _hsv(np.asarray(view))
    # Leaf = green or yellow/brown tissue, the same colour rule as preprocessing/image_quality.py.
    leaf = ((h > 60) & (h < 170) & (s > 0.18) & (v > 0.15)) | ((h >= 10) & (h <= 60) & (s > 0.25) & (v > 0.12))
    n_hot = max(int(hot.sum()), 1)
    return {
        "method": "grad-cam",
        "layer": "features[-1] (1280 x 7 x 7)",
        "explainedClass": label,
        "heatmap": _data_url(overlay),
        "original": _data_url(view),
        # Share of the photo the model relied on most (cam >= 0.5).
        "focusArea": round(float(hot.mean()), 3),
        # How much of that area is leaf. Low means the model leaned on the background.
        "focusOnLeaf": round(float((hot & leaf).sum() / n_hot), 3),
    }
