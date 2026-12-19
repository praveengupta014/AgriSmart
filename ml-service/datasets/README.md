# Datasets

Datasets are not committed. Download them here before training.

| File / folder | Used by | Source |
|---|---|---|
| `Crop_recommendation.csv` | `training/train_crop.py` | Kaggle "Crop Recommendation Dataset" (columns `N,P,K,temperature,humidity,ph,rainfall,label`) |
| `plantvillage/` | `training/train_disease.py` | PlantVillage (color) — one sub-folder per class, e.g. `Tomato___Early_blight/` |
| `plantvillage/unknown/` | `training/train_disease.py` | Your own non-leaf / blurry / other-crop photos, so the model can say "not sure" |

Field photos from Indian farms (different light, soil and backgrounds) should be added to
the test split before any accuracy number is reported: PlantVillage images are lab photos,
and accuracy on them is much higher than in the field.
