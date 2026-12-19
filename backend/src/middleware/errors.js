export function notFound(_req, res) {
  res.status(404).json({ error: 'Not found' })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const status = err.status ?? 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: status >= 500 ? 'Internal error' : err.message })
}

export const httpError = (status, message) => Object.assign(new Error(message), { status })

// Wrap async handlers so rejections reach errorHandler
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
