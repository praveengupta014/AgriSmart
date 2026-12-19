// Client-side stand-in for the Random Forest / XGBoost crop recommender (blueprint §07, Model 2).
// Uses per-crop feature means from the public Crop Recommendation dataset and a scaled distance.
// The real model runs in ml-service; this keeps the demo working offline.

export const CROP_PROFILES = {
  rice:        { hi: 'धान',        N: 80,  P: 48,  K: 40,  temperature: 23.7, humidity: 82, ph: 6.4, rainfall: 236 },
  maize:       { hi: 'मक्का',      N: 78,  P: 48,  K: 20,  temperature: 22.4, humidity: 65, ph: 6.2, rainfall: 85 },
  chickpea:    { hi: 'चना',        N: 40,  P: 68,  K: 80,  temperature: 18.9, humidity: 17, ph: 7.3, rainfall: 80 },
  kidneybeans: { hi: 'राजमा',      N: 21,  P: 67,  K: 20,  temperature: 20.1, humidity: 22, ph: 5.7, rainfall: 106 },
  pigeonpeas:  { hi: 'अरहर',       N: 21,  P: 68,  K: 20,  temperature: 27.7, humidity: 48, ph: 5.8, rainfall: 149 },
  mothbeans:   { hi: 'मोठ',        N: 21,  P: 48,  K: 20,  temperature: 28.2, humidity: 53, ph: 6.8, rainfall: 51 },
  mungbean:    { hi: 'मूंग',        N: 21,  P: 47,  K: 20,  temperature: 28.5, humidity: 85, ph: 6.7, rainfall: 48 },
  blackgram:   { hi: 'उड़द',        N: 40,  P: 67,  K: 19,  temperature: 30.0, humidity: 65, ph: 7.1, rainfall: 68 },
  lentil:      { hi: 'मसूर',       N: 19,  P: 68,  K: 19,  temperature: 24.5, humidity: 65, ph: 6.9, rainfall: 46 },
  pomegranate: { hi: 'अनार',       N: 19,  P: 19,  K: 40,  temperature: 21.8, humidity: 90, ph: 6.4, rainfall: 107 },
  banana:      { hi: 'केला',       N: 100, P: 82,  K: 50,  temperature: 27.4, humidity: 80, ph: 6.0, rainfall: 105 },
  mango:       { hi: 'आम',         N: 20,  P: 27,  K: 30,  temperature: 31.2, humidity: 50, ph: 5.8, rainfall: 95 },
  grapes:      { hi: 'अंगूर',       N: 23,  P: 133, K: 200, temperature: 23.8, humidity: 82, ph: 6.0, rainfall: 70 },
  watermelon:  { hi: 'तरबूज़',      N: 99,  P: 17,  K: 50,  temperature: 25.6, humidity: 85, ph: 6.5, rainfall: 51 },
  muskmelon:   { hi: 'ख़रबूज़ा',     N: 100, P: 18,  K: 50,  temperature: 28.7, humidity: 92, ph: 6.4, rainfall: 25 },
  orange:      { hi: 'संतरा',       N: 20,  P: 17,  K: 10,  temperature: 22.8, humidity: 92, ph: 7.0, rainfall: 110 },
  papaya:      { hi: 'पपीता',       N: 50,  P: 59,  K: 50,  temperature: 33.7, humidity: 92, ph: 6.7, rainfall: 143 },
  coconut:     { hi: 'नारियल',      N: 22,  P: 17,  K: 31,  temperature: 27.4, humidity: 95, ph: 6.0, rainfall: 176 },
  cotton:      { hi: 'कपास',       N: 118, P: 46,  K: 20,  temperature: 24.0, humidity: 80, ph: 6.9, rainfall: 80 },
  jute:        { hi: 'जूट',         N: 78,  P: 47,  K: 40,  temperature: 25.0, humidity: 80, ph: 6.7, rainfall: 175 },
  coffee:      { hi: 'कॉफ़ी',       N: 101, P: 29,  K: 30,  temperature: 25.5, humidity: 59, ph: 6.8, rainfall: 158 },
}

const SCALE = { N: 37, P: 33, K: 50, temperature: 5, humidity: 22, ph: 0.77, rainfall: 55 }
const FEATURES = Object.keys(SCALE)
const LABELS = {
  N: ['Nitrogen', 'नाइट्रोजन'], P: ['Phosphorus', 'फ़ॉस्फ़ोरस'], K: ['Potassium', 'पोटाश'],
  temperature: ['Temperature', 'तापमान'], humidity: ['Humidity', 'नमी'], ph: ['Soil pH', 'मिट्टी pH'], rainfall: ['Rainfall', 'बारिश'],
}

export function recommendCrops(input) {
  const x = Object.fromEntries(FEATURES.map((f) => [f, Number(input[f])]))
  const scored = Object.entries(CROP_PROFILES).map(([crop, p]) => {
    const diffs = FEATURES.map((f) => ({ f, z: (x[f] - p[f]) / SCALE[f] }))
    const d2 = diffs.reduce((s, d) => s + d.z * d.z, 0)
    return { crop, hi: p.hi, d2, diffs, profile: p }
  })
  const minD = Math.min(...scored.map((s) => s.d2))
  const weights = scored.map((s) => Math.exp(-(s.d2 - minD) / 2))
  const total = weights.reduce((a, b) => a + b, 0)

  const ranked = scored
    .map((s, i) => ({ ...s, score: weights[i] / total }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => {
      const sorted = [...s.diffs].sort((a, b) => Math.abs(a.z) - Math.abs(b.z))
      return {
        crop: s.crop,
        nameHi: s.hi,
        suitability: Math.round(s.score * 100),
        matches: sorted.slice(0, 3).map((d) => ({ feature: d.f, en: LABELS[d.f][0], hi: LABELS[d.f][1] })),
        gaps: sorted
          .filter((d) => Math.abs(d.z) > 1)
          .map((d) => ({
            feature: d.f, en: LABELS[d.f][0], hi: LABELS[d.f][1],
            direction: d.z > 0 ? 'high' : 'low',
            ideal: s.profile[d.f],
          })),
      }
    })

  return { model: 'demo-distance-v1', recommendations: ranked, input: x }
}
