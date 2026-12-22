import { Router } from 'express'
import multer from 'multer'
import { mockDiagnosis } from '../data/demoData.js'
import { ah, httpError } from '../middleware/errors.js'
import { ml } from '../services/mlService.js'
import { presignUpload, presignView, putImage } from '../services/s3Service.js'
import { addScan, getScan, listScans } from '../services/repo.js'

const r = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype)),
})

// Optional: client uploads straight to S3 with a presigned URL, then calls /analyze with the key.
r.post('/upload-url', ah(async (req, res) => {
  const p = await presignUpload(req.user.sub, req.body?.contentType ?? 'image/jpeg')
  if (!p) throw httpError(501, 'S3 not configured')
  res.json(p)
}))

r.post('/analyze', upload.single('image'), ah(async (req, res) => {
  if (!req.file) throw httpError(400, 'image (jpeg/png/webp, ≤8 MB) is required')
  const crop = String(req.body.crop ?? 'tomato')

  const s3Key = await putImage(req.user.sub, req.file.buffer, req.file.mimetype)
  let result
  try {
    result = await ml.predictDisease(req.file.buffer, req.file.mimetype, crop)
  } catch {
    result = { ...mockDiagnosis(crop), model: 'demo (ml-service offline)' }
  }
  // The Grad-CAM heatmap (~40 KB of base64) is returned once and not stored with the scan,
  // so scan history stays small.
  const { explanation = null, ...stored } = result
  const scan = await addScan(req.user.sub, { ...stored, id: stored.id ?? `scan_${Date.now()}`, crop, s3Key, createdAt: new Date().toISOString() })
  res.json({ ...scan, explanation })
}))

r.get('/history', ah(async (req, res) => res.json({ scans: await listScans(req.user.sub, 50) })))

r.get('/:id', ah(async (req, res) => {
  const scan = await getScan(req.user.sub, req.params.id)
  if (!scan) throw httpError(404, 'Scan not found')
  res.json({ ...scan, imageUrl: await presignView(scan.s3Key) })
}))

export default r
