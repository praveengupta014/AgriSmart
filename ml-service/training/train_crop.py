"""Train the crop recommender: Random Forest vs XGBoost, stratified 5-fold CV, macro F1.

    python training/train_crop.py --data datasets/Crop_recommendation.csv

Writes models/crop_model.joblib (the better model, refit on all data) and
models/crop_metrics.json. app.py picks the model up on the next start.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.preprocessing import LabelEncoder

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
ROOT = Path(__file__).resolve().parent.parent


def candidates(n_classes: int) -> dict:
    models = {"random_forest": RandomForestClassifier(n_estimators=300, min_samples_leaf=2,
                                                      class_weight="balanced", random_state=42, n_jobs=-1)}
    try:
        from xgboost import XGBClassifier
        models["xgboost"] = XGBClassifier(n_estimators=400, max_depth=5, learning_rate=0.08,
                                          subsample=0.9, colsample_bytree=0.9,
                                          objective="multi:softprob", num_class=n_classes,
                                          eval_metric="mlogloss", random_state=42, n_jobs=-1)
    except Exception as exc:
        print(f"xgboost unavailable ({exc.__class__.__name__}) — using Random Forest only")
    return models


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(ROOT / "datasets" / "Crop_recommendation.csv"))
    args = ap.parse_args()

    df = pd.read_csv(args.data)
    missing = set(FEATURES + ["label"]) - set(df.columns)
    if missing:
        raise SystemExit(f"CSV is missing columns: {sorted(missing)}")
    df = df.dropna(subset=FEATURES + ["label"]).drop_duplicates()

    enc = LabelEncoder()
    y = enc.fit_transform(df["label"])
    X = df[FEATURES]

    # Hold out 20% that no model selection ever sees.
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    results = {}
    for name, model in candidates(len(enc.classes_)).items():
        pred = cross_val_predict(model, X_tr, y_tr, cv=cv)
        results[name] = float(f1_score(y_tr, pred, average="macro"))
        print(f"{name:14s} CV macro-F1 = {results[name]:.4f}")

    best = max(results, key=results.get)
    model = candidates(len(enc.classes_))[best]
    model.fit(X_tr, y_tr)
    test_pred = model.predict(X_te)
    test_f1 = float(f1_score(y_te, test_pred, average="macro"))
    print(f"\nBest: {best}  held-out macro-F1 = {test_f1:.4f}\n")
    print(classification_report(y_te, test_pred, target_names=enc.classes_, digits=3))

    # Refit on everything for serving.
    model.fit(X, y)
    out = ROOT / "models"
    out.mkdir(exist_ok=True)

    # predict_proba columns follow the encoder's class order.
    joblib.dump({"model": model, "classes": list(enc.classes_), "name": f"{best}-v1"}, out / "crop_model.joblib")
    (out / "crop_metrics.json").write_text(json.dumps({
        "cv_macro_f1": results, "selected": best, "holdout_macro_f1": test_f1,
        "n_rows": int(len(df)), "classes": list(enc.classes_),
        "class_counts": {k: int(v) for k, v in zip(*np.unique(df["label"], return_counts=True))},
    }, indent=2))
    print(f"Saved {out / 'crop_model.joblib'}")


if __name__ == "__main__":
    main()
