"""Image checks run before any disease prediction (blueprint: image-quality check + unknown class).

The same checks run in the browser (frontend/src/hooks/useImageQuality.js); they are repeated
here because the API can be called directly.
"""
from __future__ import annotations

import io
from dataclasses import dataclass, field

import numpy as np
from PIL import Image, ImageOps

MIN_SIDE = 224


@dataclass
class Quality:
    ok: bool
    brightness: float
    sharpness: float
    leaf_ratio: float
    lesion_ratio: float
    issues: list[str] = field(default_factory=list)

    def as_dict(self) -> dict:
        return {
            "ok": self.ok,
            "brightness": round(self.brightness, 1),
            "sharpness": round(self.sharpness, 1),
            "leafRatio": round(self.leaf_ratio, 3),
            "lesionRatio": round(self.lesion_ratio, 3),
            "issues": self.issues,
        }


def load_image(data: bytes) -> Image.Image:
    img = Image.open(io.BytesIO(data))
    img = ImageOps.exif_transpose(img)  # phone photos are often stored sideways
    return img.convert("RGB")


def _hsv(arr: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    rgb = arr.astype(np.float32) / 255.0
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn + 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
    return h, s, mx


def check_quality(img: Image.Image) -> Quality:
    issues: list[str] = []
    if min(img.size) < MIN_SIDE:
        issues.append("too_small")

    small = img.copy()
    small.thumbnail((256, 256))
    arr = np.asarray(small)
    gray = arr.mean(-1)

    brightness = float(gray.mean())
    if brightness < 50:
        issues.append("too_dark")
    elif brightness > 215:
        issues.append("too_bright")

    # Variance of the Laplacian: low means blurry.
    lap = (-4 * gray[1:-1, 1:-1] + gray[:-2, 1:-1] + gray[2:, 1:-1] + gray[1:-1, :-2] + gray[1:-1, 2:])
    sharpness = float(lap.var())
    if sharpness < 60:
        issues.append("blurry")

    h, s, v = _hsv(arr)
    green = (h > 60) & (h < 170) & (s > 0.18) & (v > 0.15)
    # Yellow / brown tissue: typical of lesions, chlorosis and rust pustules.
    lesion = (h >= 10) & (h <= 60) & (s > 0.25) & (v > 0.12)
    plant = green | lesion
    leaf_ratio = float(plant.mean())
    lesion_ratio = float(lesion.sum() / max(plant.sum(), 1))
    if leaf_ratio < 0.15:
        issues.append("no_leaf")

    return Quality(not issues, brightness, sharpness, leaf_ratio, lesion_ratio, issues)
