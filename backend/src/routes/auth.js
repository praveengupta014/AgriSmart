import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { ah } from '../middleware/errors.js'

// Cognito owns register/login (hosted UI or Amplify Auth on the client). These routes only
// handle the farmer profile that lives in MongoDB, keyed by the Cognito `sub`.
const r = Router()
const profiles = new Map()

r.post('/register', (_req, res) => res.status(410).json({ error: 'Sign-up is handled by Amazon Cognito on the client.' }))
r.post('/login', (_req, res) => res.status(410).json({ error: 'Login is handled by Amazon Cognito on the client.' }))

r.get('/profile', requireAuth, ah(async (req, res) => {
  res.json({ profile: profiles.get(req.user.sub) ?? { ...req.user, preferredLanguage: 'hi' } })
}))

r.put('/profile', requireAuth, ah(async (req, res) => {
  const { name, preferredLanguage, district, state } = req.body ?? {}
  const prev = profiles.get(req.user.sub) ?? req.user
  const profile = { ...prev, ...(name && { name: String(name).slice(0, 80) }), ...(preferredLanguage && { preferredLanguage }), ...(district && { district }), ...(state && { state }) }
  profiles.set(req.user.sub, profile)
  res.json({ profile })
}))

export default r
