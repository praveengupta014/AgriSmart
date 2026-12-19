// Turns a forecast into farming advice (blueprint §02 "Weather Intelligence").
// Same rules live in backend/src/services/weatherService.js.

export const WEATHER_CODES = {
  0: ['Clear sky', 'साफ़ आसमान', '☀️'],
  1: ['Mainly clear', 'ज़्यादातर साफ़', '🌤️'],
  2: ['Partly cloudy', 'आंशिक बादल', '⛅'],
  3: ['Overcast', 'बादल छाए', '☁️'],
  45: ['Fog', 'कोहरा', '🌫️'],
  48: ['Rime fog', 'घना कोहरा', '🌫️'],
  51: ['Light drizzle', 'हल्की फुहार', '🌦️'],
  53: ['Drizzle', 'फुहार', '🌦️'],
  55: ['Heavy drizzle', 'तेज़ फुहार', '🌧️'],
  61: ['Light rain', 'हल्की बारिश', '🌦️'],
  63: ['Rain', 'बारिश', '🌧️'],
  65: ['Heavy rain', 'तेज़ बारिश', '🌧️'],
  80: ['Rain showers', 'बौछारें', '🌦️'],
  81: ['Rain showers', 'बौछारें', '🌧️'],
  82: ['Violent showers', 'तेज़ बौछारें', '⛈️'],
  95: ['Thunderstorm', 'आंधी-तूफ़ान', '⛈️'],
  96: ['Thunderstorm + hail', 'ओलावृष्टि', '⛈️'],
  99: ['Thunderstorm + hail', 'ओलावृष्टि', '⛈️'],
}

export const describeCode = (code, lang) => {
  const c = WEATHER_CODES[code] ?? WEATHER_CODES[Object.keys(WEATHER_CODES).reverse().find((k) => k <= code)] ?? WEATHER_CODES[2]
  return { label: lang === 'en' ? c[0] : c[1], icon: c[2] }
}

export function deriveWeatherAlerts(w) {
  const alerts = []
  const [d0, d1] = w.daily
  const next48Rain = (d0?.rain ?? 0) + (d1?.rain ?? 0)
  const maxProb = Math.max(d0?.rainProb ?? 0, d1?.rainProb ?? 0)

  if (maxProb >= 60 || next48Rain >= 5) {
    alerts.push({
      level: 'warning', type: 'spraying',
      en: `Rain likely in the next 48 h (${maxProb}% chance, ~${next48Rain.toFixed(0)} mm). Postpone pesticide spraying.`,
      hi: `अगले 48 घंटे में बारिश की संभावना (${maxProb}%, ~${next48Rain.toFixed(0)} मिमी)। कीटनाशक छिड़काव टालें।`,
    })
    alerts.push({
      level: 'info', type: 'irrigation',
      en: 'Expected rain can replace your next irrigation. Check soil moisture before watering.',
      hi: 'आने वाली बारिश अगली सिंचाई की जगह ले सकती है। पानी देने से पहले मिट्टी की नमी जांचें।',
    })
  }
  if (w.daily.slice(0, 3).some((d) => d.wind >= 20)) {
    alerts.push({
      level: 'warning', type: 'spraying',
      en: 'Strong winds expected (20+ km/h). Spray drift risk — spray early morning only.',
      hi: 'तेज़ हवा (20+ किमी/घंटा) की संभावना। छिड़काव केवल सुबह जल्दी करें।',
    })
  }
  if (w.daily.slice(0, 3).some((d) => d.max >= 40)) {
    alerts.push({
      level: 'danger', type: 'heat',
      en: 'Heat stress risk (40°C+). Irrigate in the evening and mulch to save moisture.',
      hi: 'लू का खतरा (40°C+)। शाम को सिंचाई करें और नमी बचाने के लिए मल्चिंग करें।',
    })
  }
  if (w.daily.slice(0, 3).some((d) => d.min <= 4)) {
    alerts.push({
      level: 'danger', type: 'frost',
      en: 'Frost risk at night (≤4°C). Light irrigation in the evening helps protect crops.',
      hi: 'रात में पाले का खतरा (≤4°C)। शाम को हल्की सिंचाई फसल को बचाने में मदद करती है।',
    })
  }
  const dryRun = w.daily.slice(0, 5).every((d) => (d.rainProb ?? 0) < 20)
  if (dryRun && !alerts.length) {
    alerts.push({
      level: 'good', type: 'harvest',
      en: 'Dry spell for the next 5 days — good window for spraying, harvesting and drying produce.',
      hi: 'अगले 5 दिन सूखा मौसम — छिड़काव, कटाई और उपज सुखाने के लिए अच्छा समय।',
    })
  }
  return alerts
}
