# Model artefacts (not committed)

| File | Made by | Used by |
|---|---|---|
| `disease_effnet_b0.pt`, `disease_labels.json` | `training/train_disease.py` | `inference/disease.py` (needs `torch` + `torchvision`) |
| `disease_centroids.npy` | `training/build_leaf_check.py` (re-run after every disease training) | `inference/disease.py`: photos far from every class → `uncertain`, reason `not_a_leaf` |
| `crop_model.joblib` | `training/train_crop.py` | `inference/crop.py` |

If a file is missing, the service falls back to a labelled demo mode (see `GET /health`).
In production, keep artefacts in S3 and download them at container start.
