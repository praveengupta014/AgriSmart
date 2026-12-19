import { Router } from 'express'
import { ah, httpError } from '../middleware/errors.js'
import { createFarm, deleteFarm, getFarm, listFarms, updateFarm } from '../services/repo.js'

const r = Router()

r.get('/', ah(async (req, res) => res.json({ farms: await listFarms(req.user.sub) })))

r.get('/:id', ah(async (req, res) => {
  const farm = await getFarm(req.user.sub, req.params.id) // only the owner's farms are visible
  if (!farm) throw httpError(404, 'Farm not found')
  res.json({ farm })
}))

r.post('/', ah(async (req, res) => {
  const b = req.body ?? {}
  if (!b.name) throw httpError(400, 'name is required')
  const farm = await createFarm(req.user.sub, {
    id: `f${Date.now()}`,
    name: String(b.name).slice(0, 80),
    district: b.district ?? '', state: b.state ?? '',
    lat: Number(b.lat) || 0, lon: Number(b.lon) || 0,
    areaAcres: Number(b.areaAcres) || 0,
    soilType: b.soilType ?? 'loamy', irrigationSource: b.irrigationSource ?? '',
    crops: Array.isArray(b.crops) ? b.crops : [],
    soil: b.soil ?? {},
  })
  res.status(201).json({ farm })
}))

r.put('/:id', ah(async (req, res) => {
  const { id: _ignore, ...patch } = req.body ?? {}
  const farm = await updateFarm(req.user.sub, req.params.id, patch)
  if (!farm) throw httpError(404, 'Farm not found')
  res.json({ farm })
}))

r.delete('/:id', ah(async (req, res) => {
  await deleteFarm(req.user.sub, req.params.id)
  res.status(204).end()
}))

export default r
