import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import morgan from 'morgan'
import { config } from './config/env.js'
import { requireAuth } from './middleware/auth.js'
import { errorHandler, notFound } from './middleware/errors.js'
import assistantRoutes from './routes/assistant.js'
import authRoutes from './routes/auth.js'
import cropRoutes from './routes/crops.js'
import diseaseRoutes from './routes/disease.js'
import farmRoutes from './routes/farms.js'
import irrigationRoutes from './routes/irrigation.js'
import marketRoutes from './routes/market.js'
import weatherRoutes from './routes/weather.js'

export function createApp() {
  const app = express()
  app.use(helmet())
  app.use(cors({ origin: config.corsOrigin.split(','), credentials: true }))
  app.use(express.json({ limit: '1mb' }))
  app.use(morgan('tiny')) // stdout → CloudWatch Logs on ECS

  app.get('/api/health', (_req, res) => res.json({ ok: true, demoMode: config.demoMode, bedrock: config.bedrock.enabled }))

  // Stricter limits on the expensive AI / ML endpoints (blueprint §06 API security)
  const aiLimiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false })
  const apiLimiter = rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false })

  app.use('/api', apiLimiter)
  app.use('/api/auth', authRoutes)
  app.use('/api/farms', requireAuth, farmRoutes)
  app.use('/api/disease', requireAuth, aiLimiter, diseaseRoutes)
  app.use('/api/crops', requireAuth, cropRoutes)
  app.use('/api/weather', requireAuth, weatherRoutes)
  app.use('/api/irrigation', requireAuth, irrigationRoutes)
  app.use('/api/assistant', requireAuth, aiLimiter, assistantRoutes)
  app.use('/api/market', requireAuth, marketRoutes)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
