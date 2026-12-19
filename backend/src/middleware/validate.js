import { httpError } from './errors.js'

// Minimal numeric-range validator for ML inputs. Swap for zod if the schema grows.
export const numbers = (spec) => (req, _res, next) => {
  for (const [key, [min, max]] of Object.entries(spec)) {
    const v = Number(req.body?.[key])
    if (!Number.isFinite(v) || v < min || v > max) return next(httpError(400, `${key} must be a number between ${min} and ${max}`))
    req.body[key] = v
  }
  next()
}

export const oneOf = (key, values) => (req, _res, next) =>
  values.includes(req.body?.[key]) ? next() : next(httpError(400, `${key} must be one of ${values.join(', ')}`))
