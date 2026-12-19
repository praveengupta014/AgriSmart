import { Router } from 'express'
import { ah, httpError } from '../middleware/errors.js'
import { getForecast } from '../services/weatherService.js'

const r = Router()

const coords = (req) => {
  const lat = Number(req.query.lat), lon = Number(req.query.lon)
  if (!(lat >= 6 && lat <= 38 && lon >= 68 && lon <= 98)) throw httpError(400, 'lat/lon must be inside India')
  return [lat, lon]
}

r.get('/current', ah(async (req, res) => { const w = await getForecast(...coords(req)); res.json({ current: w.current, provider: w.provider, fetchedAt: w.fetchedAt }) }))
r.get('/forecast', ah(async (req, res) => res.json(await getForecast(...coords(req)))))
r.get('/alerts', ah(async (req, res) => { const w = await getForecast(...coords(req)); res.json({ alerts: w.alerts, fetchedAt: w.fetchedAt }) }))

export default r
