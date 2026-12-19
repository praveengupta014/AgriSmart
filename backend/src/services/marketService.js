import { config } from '../config/env.js'
import { MARKET_CROPS, marketData } from '../data/demoData.js'

// Live mandi prices: data.gov.in "Current daily price of various commodities from various markets (Mandi)"
// (Agmarknet). Needs a free API key from data.gov.in. Falls back to demo data without one.
const RESOURCE = '9ef84268-d588-465a-a308-a864a43d0070'
const COMMODITY = { wheat: 'Wheat', mustard: 'Mustard', soybean: 'Soyabean', gram: 'Bengal Gram(Gram)(Whole)', garlic: 'Garlic', onion: 'Onion' }

export async function getPrices(crop, state = 'Rajasthan') {
  const demo = marketData(crop)
  if (!config.dataGovApiKey || !COMMODITY[crop]) return { ...demo, live: false }

  const url = new URL(`https://api.data.gov.in/resource/${RESOURCE}`)
  url.searchParams.set('api-key', config.dataGovApiKey)
  url.searchParams.set('format', 'json')
  url.searchParams.set('limit', '50')
  url.searchParams.set('filters[state]', state)
  url.searchParams.set('filters[commodity]', COMMODITY[crop])
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    const j = await res.json()
    if (!j.records?.length) return { ...demo, live: false }
    const mandis = j.records.map((r) => ({
      mandi: `${r.market} (${r.district})`,
      distanceKm: null,
      min: Number(r.min_price), max: Number(r.max_price), modal: Number(r.modal_price),
      arrivalsQtl: null,
      reportedAt: new Date(r.arrival_date.split('/').reverse().join('-')).toISOString(),
    }))
    // Trend needs a history store (market_prices collection filled by a scheduled Lambda); demo until then.
    return { ...demo, mandis, source: 'Agmarknet via data.gov.in (trend: demo)', fetchedAt: new Date().toISOString(), live: true }
  } catch {
    return { ...demo, live: false }
  }
}

export const MARKET_CROP_LIST = Object.keys(MARKET_CROPS)
