import { Router } from 'express'
import { ah, httpError } from '../middleware/errors.js'
import { numbers } from '../middleware/validate.js'
import { ml } from '../services/mlService.js'
import { userStore } from '../services/store.js'

const r = Router()

const CATALOG = [
  { crop: 'wheat', season: 'rabi', sowing: 'Nov–Dec', durationDays: 120, hi: 'गेहूं' },
  { crop: 'mustard', season: 'rabi', sowing: 'Oct–Nov', durationDays: 110, hi: 'सरसों' },
  { crop: 'gram', season: 'rabi', sowing: 'Oct–Nov', durationDays: 100, hi: 'चना' },
  { crop: 'soybean', season: 'kharif', sowing: 'Jun–Jul', durationDays: 95, hi: 'सोयाबीन' },
  { crop: 'maize', season: 'kharif', sowing: 'Jun–Jul', durationDays: 100, hi: 'मक्का' },
  { crop: 'cotton', season: 'kharif', sowing: 'May–Jun', durationDays: 170, hi: 'कपास' },
  { crop: 'rice', season: 'kharif', sowing: 'Jun–Jul', durationDays: 130, hi: 'धान' },
]

r.post('/recommend',
  numbers({ N: [0, 300], P: [0, 300], K: [0, 400], temperature: [-5, 55], humidity: [0, 100], ph: [0, 14], rainfall: [0, 3000] }),
  ah(async (req, res) => {
    const result = await ml.recommendCrops(req.body) // 502 if ml-service is down → frontend falls back
    const id = `rec_${Date.now()}`
    userStore(req.user.sub).recommendations.set(id, result)
    res.json({ id, ...result })
  }))

r.get('/recommendations/:id', (req, res, next) => {
  const rec = userStore(req.user.sub).recommendations.get(req.params.id)
  rec ? res.json(rec) : next(httpError(404, 'Not found'))
})

r.get('/catalog', (_req, res) => res.json({ crops: CATALOG }))

export default r
