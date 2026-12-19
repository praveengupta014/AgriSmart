// Rule-based stand-in for the irrigation classifier/regressor (blueprint §07, Model 3).
// Advisory only — never triggers a pump (blueprint safety rule).

const STAGE_KC = { initial: 0.5, vegetative: 0.8, flowering: 1.15, maturity: 0.7 }
// Moisture (% volumetric) below which irrigation is advised, per soil type
const SOIL_THRESHOLD = { sandy: 14, loamy: 22, clay: 30, black: 32 }
const CROP_FACTOR = { wheat: 1.0, mustard: 0.85, rice: 1.4, cotton: 1.1, maize: 1.05, gram: 0.75, soybean: 1.0, vegetables: 1.15 }

export function predictIrrigation({ moisture, temperature, humidity, rainForecast, crop, stage, soil }) {
  const m = Number(moisture), t = Number(temperature), h = Number(humidity), rain = Number(rainForecast)
  const threshold = SOIL_THRESHOLD[soil] ?? 22
  const kc = (STAGE_KC[stage] ?? 0.8) * (CROP_FACTOR[crop] ?? 1)
  // Rough reference evapotranspiration (mm/day) from temperature & humidity
  const et0 = Math.max(1.5, 0.16 * t + 2.2 - 0.025 * h)
  const etc = et0 * kc
  const deficit = Math.max(0, threshold + 8 - m) // % points below field-comfortable level
  const reasons = []

  let decision = 'no'
  if (m < threshold) {
    decision = 'yes'
    reasons.push({ en: `Soil moisture ${m}% is below the ${threshold}% threshold for ${soil} soil.`, hi: `मिट्टी की नमी ${m}% है, जो ${soil} मिट्टी की सीमा ${threshold}% से कम है।` })
  } else if (m < threshold + 6 && etc > 4) {
    decision = 'soon'
    reasons.push({ en: `Moisture is close to the threshold and crop water use is high (~${etc.toFixed(1)} mm/day).`, hi: `नमी सीमा के पास है और फसल की पानी खपत ज़्यादा है (~${etc.toFixed(1)} मिमी/दिन)।` })
  } else {
    reasons.push({ en: `Soil moisture ${m}% is adequate.`, hi: `मिट्टी की नमी ${m}% पर्याप्त है।` })
  }

  if (rain >= 10 && decision !== 'no') {
    decision = 'wait'
    reasons.push({ en: `${rain} mm rain is forecast in 48 h — wait and re-check after the rain.`, hi: `48 घंटे में ${rain} मिमी बारिश का अनुमान — बारिश के बाद दोबारा जांचें।` })
  }
  if (stage === 'flowering') {
    reasons.push({ en: 'Flowering is a water-sensitive stage; avoid stress.', hi: 'फूल आने की अवस्था पानी के प्रति संवेदनशील है; पानी की कमी न होने दें।' })
  }

  const amountMm = decision === 'yes' || decision === 'soon' ? Math.round(Math.max(20, deficit * 3 + etc * 2)) : 0
  const confidence = decision === 'wait' ? 0.72 : Math.min(0.95, 0.65 + Math.abs(m - threshold) / 40)

  return {
    model: 'demo-rules-v1',
    decision, // yes | soon | wait | no
    amountMm,
    litresPerAcre: amountMm * 4047, // 1 mm over 1 acre ≈ 4,047 L
    etcMmPerDay: Number(etc.toFixed(1)),
    confidence: Number(confidence.toFixed(2)),
    reasons,
    bestTime: t > 30 ? 'evening' : 'early-morning',
  }
}
