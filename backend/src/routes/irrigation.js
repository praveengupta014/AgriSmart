import { Router } from 'express'
import { ah } from '../middleware/errors.js'
import { numbers, oneOf } from '../middleware/validate.js'
import { ml } from '../services/mlService.js'
import { addIrrigationLog, listIrrigationLogs } from '../services/repo.js'

const r = Router()

// Advisory only: this API never actuates a pump (blueprint safety rule).
r.post('/predict',
  numbers({ moisture: [0, 100], temperature: [-5, 55], humidity: [0, 100], rainForecast: [0, 500] }),
  oneOf('stage', ['initial', 'vegetative', 'flowering', 'maturity']),
  oneOf('soil', ['sandy', 'loamy', 'clay', 'black']),
  ah(async (req, res) => res.json(await ml.predictIrrigation(req.body))))

r.get('/history', ah(async (req, res) => res.json({ logs: await listIrrigationLogs(req.user.sub) })))

r.post('/log', ah(async (req, res) => {
  const { farmId, crop, amountMm, method, prediction } = req.body ?? {}
  const entry = { farmId, crop, amountMm: Number(amountMm) || 0, method, prediction, manual: true, date: new Date().toISOString() }
  res.status(201).json(await addIrrigationLog(req.user.sub, entry))
}))

export default r
