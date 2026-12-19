import { createRemoteJWKSet, jwtVerify } from 'jose'
import { config } from '../config/env.js'

// Cognito owns sign-up/login/passwords; the backend only verifies the Cognito JWT (blueprint §13).
const issuer = config.cognito.userPoolId
  ? `https://cognito-idp.${config.awsRegion}.amazonaws.com/${config.cognito.userPoolId}`
  : null
const jwks = issuer ? createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`)) : null

export const DEMO_USER = { sub: 'demo-farmer', name: 'Ramesh Kumar', role: 'farmer', district: 'Chittorgarh', state: 'Rajasthan' }

export async function requireAuth(req, res, next) {
  if (config.demoMode) {
    req.user = DEMO_USER
    return next()
  }
  const token = req.headers.authorization?.replace(/^Bearer /, '')
  if (!token) return res.status(401).json({ error: 'Missing token' })
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer })
    if (payload.token_use === 'id' && payload.aud !== config.cognito.clientId) throw new Error('aud')
    if (payload.token_use === 'access' && payload.client_id !== config.cognito.clientId) throw new Error('client')
    req.user = { sub: payload.sub, role: payload['custom:role'] ?? 'farmer', groups: payload['cognito:groups'] ?? [] }
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ error: 'Forbidden' })
