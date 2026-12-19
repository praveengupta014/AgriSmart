import { Router } from 'express'
import { ah, httpError } from '../middleware/errors.js'
import { MARKET_CROP_LIST, getPrices } from '../services/marketService.js'

const r = Router()
const cropOf = (req) => {
  const c = String(req.query.crop ?? 'wheat')
  if (!MARKET_CROP_LIST.includes(c)) throw httpError(400, `crop must be one of ${MARKET_CROP_LIST.join(', ')}`)
  return c
}

r.get('/prices', ah(async (req, res) => res.json(await getPrices(cropOf(req), req.query.state))))
r.get('/trends', ah(async (req, res) => { const d = await getPrices(cropOf(req)); res.json({ crop: d.crop, trend: d.trend, msp: d.msp, source: d.source }) }))
r.get('/compare', ah(async (req, res) => { const d = await getPrices(cropOf(req), req.query.state); res.json({ crop: d.crop, mandis: [...d.mandis].sort((a, b) => b.modal - a.modal), fetchedAt: d.fetchedAt }) }))

export default r
