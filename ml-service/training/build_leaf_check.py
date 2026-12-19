"""Build the "is this a leaf the model knows?" check for the trained disease model.

Stand-in until the dataset has a real `unknown` class. It stores one average embedding per class
(models/disease_centroids.npy). At prediction time, a photo whose embedding is far from every
class average is reported as uncertain instead of being given a disease name.

Run after train_disease.py:
    python training/build_leaf_check.py
"""
from __future__ import annotations

import argparse
import json
import random
import sys
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from inference import disease as D  # noqa: E402
from preprocessing.image_quality import load_image  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(ROOT / "datasets" / "plantvillage"))
    ap.add_argument("--per-class", type=int, default=80)
    ap.add_argument("--seed", type=int, default=1)
    args = ap.parse_args()

    if D._load() is None:
        sys.exit("No trained model found. Run training/train_disease.py first.")
    rng = random.Random(args.seed)
    centroids = []
    for label in D._labels:
        files = sorted(p for p in (Path(args.data) / label).iterdir() if p.is_file())
        pick = rng.sample(files, min(args.per_class, len(files)))
        embs = [D._embed_and_probs(load_image(p.read_bytes()))[0] for p in pick]
        c = np.mean(embs, axis=0)
        centroids.append(c / np.linalg.norm(c))
        print(f"{label}: {len(pick)} images")

    out = D.MODEL_DIR / "disease_centroids.npy"
    np.save(out, np.stack(centroids).astype(np.float64))
    print(f"Saved {out}  (labels order = disease_labels.json)")


if __name__ == "__main__":
    torch.set_grad_enabled(False)
    main()
