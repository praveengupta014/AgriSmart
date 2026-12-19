// API client. Every call tries the Node backend first (via /api proxy or VITE_API_URL).
// If the backend is not running, it falls back to local demo logic so the UI is always demoable.
import { recommendCrops } from './cropModel.js'
import { predictIrrigation } from './irrigationModel.js'
import { mockDiagnosis, DEMO_FARMS, DEMO_SCANS, marketData, assistantReply } from './mockData.js'
import { deriveWeatherAlerts } from './weatherRules.js'

const BASE = import.meta.env.VITE_API_URL ?? '/api'

async function request(path, { method = 'GET', body, timeout = 2500 } = {}) {
  const ctrl = new AbortController()
  const id = setTimeout(() => ctrl.abort(), timeout)
  try {
    const token = JSON.parse(localStorage.getItem('agri.token') ?? 'null')
    const res = await fetch(`${BASE}${path}`, {
      method,
      signal: ctrl.signal,
      headers: {
        ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(id)
  }
}

async function withFallback(apiCall, fallback) {
  try {
    const data = await apiCall()
    return { ...data, _source: 'api' }
  } catch {
    const data = await fallback()
    return { ...data, _source: 'demo' }
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export const api = {
  // Farms (local fallback persists to localStorage)
  getFarms: () =>
    withFallback(() => request('/farms'), async () => ({ farms: JSON.parse(localStorage.getItem('agri.farms') ?? 'null') ?? DEMO_FARMS })),
  saveFarms: (farms) => localStorage.setItem('agri.farms', JSON.stringify(farms)),

  // Crop Doctor
  analyzeLeaf: (file, crop, quality) => {
    const fd = new FormData()
    fd.append('image', file)
    fd.append('crop', crop)
    return withFallback(
      () => request('/disease/analyze', { method: 'POST', body: fd, timeout: 15000 }),
      async () => { await sleep(1400); return mockDiagnosis(crop, quality) },
    )
  },
  scanHistory: () => withFallback(() => request('/disease/history'), async () => ({ scans: DEMO_SCANS })),

  // Crop recommendation
  recommend: (input) =>
    withFallback(() => request('/crops/recommend', { method: 'POST', body: input }), async () => { await sleep(700); return recommendCrops(input) }),

  // Weather — fallback goes straight to Open-Meteo (free, no key), then to static demo values.
  weather: (lat, lon) =>
    withFallback(
      () => request(`/weather/forecast?lat=${lat}&lon=${lon}`),
      async () => {
        const w = await openMeteo(lat, lon)
        return { ...w, alerts: deriveWeatherAlerts(w) }
      },
    ),

  // Irrigation
  irrigation: (input) =>
    withFallback(() => request('/irrigation/predict', { method: 'POST', body: input }), async () => { await sleep(500); return predictIrrigation(input) }),

  // Market
  market: (crop) => withFallback(() => request(`/market/prices?crop=${encodeURIComponent(crop)}`), async () => marketData(crop)),

  // Assistant
  chat: (message, lang, history) =>
    withFallback(
      () => request('/assistant/chat', { method: 'POST', body: { message, lang, history }, timeout: 20000 }),
      async () => { await sleep(900); return assistantReply(message, lang) },
    ),
}

export async function openMeteo(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max' +
    '&timezone=Asia%2FKolkata&forecast_days=7'
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error('open-meteo')
    const j = await res.json()
    return {
      provider: 'Open-Meteo',
      fetchedAt: new Date().toISOString(),
      current: {
        temp: j.current.temperature_2m,
        humidity: j.current.relative_humidity_2m,
        wind: j.current.wind_speed_10m,
        code: j.current.weather_code,
        rain: j.current.precipitation,
      },
      daily: j.daily.time.map((d, i) => ({
        date: d,
        code: j.daily.weather_code[i],
        max: j.daily.temperature_2m_max[i],
        min: j.daily.temperature_2m_min[i],
        rain: j.daily.precipitation_sum[i],
        rainProb: j.daily.precipitation_probability_max[i],
        wind: j.daily.wind_speed_10m_max[i],
      })),
    }
  } catch {
    // Offline fallback
    const today = new Date()
    return {
      provider: 'Demo',
      fetchedAt: today.toISOString(),
      current: { temp: 24, humidity: 52, wind: 9, code: 1, rain: 0 },
      daily: Array.from({ length: 7 }, (_, i) => ({
        date: new Date(today.getTime() + i * 864e5).toISOString().slice(0, 10),
        code: [1, 2, 3, 61, 63, 2, 1][i],
        max: [27, 28, 26, 23, 22, 25, 27][i],
        min: [11, 12, 13, 14, 13, 11, 10][i],
        rain: [0, 0, 1, 8, 14, 2, 0][i],
        rainProb: [5, 10, 35, 70, 80, 30, 10][i],
        wind: [8, 10, 14, 18, 16, 11, 9][i],
      })),
    }
  }
}
