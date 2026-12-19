import { deriveWeatherAlerts } from './weatherRules.js'

// Open-Meteo: free, no API key, good India coverage. Swap for IMD data if you get access.
const cache = new Map() // key lat,lon → { at, data }
const TTL = 30 * 60 * 1000

export async function getForecast(lat, lon) {
  const key = `${(+lat).toFixed(2)},${(+lon).toFixed(2)}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.data

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max' +
    '&timezone=Asia%2FKolkata&forecast_days=7'
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw Object.assign(new Error('Weather provider unavailable'), { status: 502 })
  const j = await res.json()
  const data = {
    provider: 'Open-Meteo',
    fetchedAt: new Date().toISOString(),
    current: { temp: j.current.temperature_2m, humidity: j.current.relative_humidity_2m, wind: j.current.wind_speed_10m, code: j.current.weather_code, rain: j.current.precipitation },
    daily: j.daily.time.map((date, i) => ({
      date,
      code: j.daily.weather_code[i],
      max: j.daily.temperature_2m_max[i],
      min: j.daily.temperature_2m_min[i],
      rain: j.daily.precipitation_sum[i],
      rainProb: j.daily.precipitation_probability_max[i],
      wind: j.daily.wind_speed_10m_max[i],
    })),
  }
  data.alerts = deriveWeatherAlerts(data)
  cache.set(key, { at: Date.now(), data })
  return data
}
