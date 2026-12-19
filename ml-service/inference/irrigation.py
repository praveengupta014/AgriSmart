"""Irrigation advice (blueprint Model 3). Advisory only: this never switches a pump.

Rule-based for now, same logic as frontend/src/services/irrigationModel.js. Once there are
enough logged decisions with outcomes (irrigation_logs), replace it with a trained
classifier (irrigate yes/no) + regressor (mm), keeping these rules as a safety floor.
"""
from __future__ import annotations

STAGE_KC = {"initial": 0.5, "vegetative": 0.8, "flowering": 1.15, "maturity": 0.7}
SOIL_THRESHOLD = {"sandy": 14, "loamy": 22, "clay": 30, "black": 32}
CROP_FACTOR = {"wheat": 1.0, "mustard": 0.85, "rice": 1.4, "cotton": 1.1, "maize": 1.05,
               "gram": 0.75, "soybean": 1.0, "vegetables": 1.15}


def predict(moisture: float, temperature: float, humidity: float, rain_forecast: float,
            crop: str, stage: str, soil: str) -> dict:
    m, t, h, rain = moisture, temperature, humidity, rain_forecast
    threshold = SOIL_THRESHOLD.get(soil, 22)
    kc = STAGE_KC.get(stage, 0.8) * CROP_FACTOR.get(crop, 1.0)
    et0 = max(1.5, 0.16 * t + 2.2 - 0.025 * h)  # rough reference ET, mm/day
    etc = et0 * kc
    deficit = max(0.0, threshold + 8 - m)
    reasons = []

    decision = "no"
    if m < threshold:
        decision = "yes"
        reasons.append({"en": f"Soil moisture {m:g}% is below the {threshold}% threshold for {soil} soil.",
                        "hi": f"मिट्टी की नमी {m:g}% है, जो {soil} मिट्टी की सीमा {threshold}% से कम है।"})
    elif m < threshold + 6 and etc > 4:
        decision = "soon"
        reasons.append({"en": f"Moisture is close to the threshold and crop water use is high (~{etc:.1f} mm/day).",
                        "hi": f"नमी सीमा के पास है और फसल की पानी खपत ज़्यादा है (~{etc:.1f} मिमी/दिन)।"})
    else:
        reasons.append({"en": f"Soil moisture {m:g}% is adequate.", "hi": f"मिट्टी की नमी {m:g}% पर्याप्त है।"})

    if rain >= 10 and decision != "no":
        decision = "wait"
        reasons.append({"en": f"{rain:g} mm rain is forecast in 48 h — wait and re-check after the rain.",
                        "hi": f"48 घंटे में {rain:g} मिमी बारिश का अनुमान — बारिश के बाद दोबारा जांचें।"})
    if stage == "flowering":
        reasons.append({"en": "Flowering is a water-sensitive stage; avoid stress.",
                        "hi": "फूल आने की अवस्था पानी के प्रति संवेदनशील है; पानी की कमी न होने दें।"})

    amount = round(max(20, deficit * 3 + etc * 2)) if decision in ("yes", "soon") else 0
    conf = 0.72 if decision == "wait" else min(0.95, 0.65 + abs(m - threshold) / 40)
    return {
        "model": "rules-v1",
        "decision": decision,
        "amountMm": amount,
        "litresPerAcre": amount * 4047,  # 1 mm over 1 acre ≈ 4,047 L
        "etcMmPerDay": round(etc, 1),
        "confidence": round(conf, 2),
        "reasons": reasons,
        "bestTime": "evening" if t > 30 else "early-morning",
        "advisoryOnly": True,
    }
