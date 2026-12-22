import { config } from '../config/env.js'

// Client for the Python ML inference service (ml-service/app.py).
// In AWS the disease model can be a SageMaker endpoint; ml-service proxies to it.
async function post(path, body, isForm = false, timeoutMs = 20000) {
  const res = await fetch(`${config.mlServiceUrl}${path}`, {
    method: 'POST',
    body: isForm ? body : JSON.stringify(body),
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw Object.assign(new Error(`ML service ${path} failed (${res.status})`), { status: 502 })
  return res.json()
}

export const ml = {
  predictDisease: (buffer, mimetype, crop) => {
    const fd = new FormData()
    fd.append('image', new Blob([buffer], { type: mimetype }), 'leaf.jpg')
    fd.append('crop', crop)
    return post('/predict/disease', fd, true)
  },
  recommendCrops: (input) => post('/predict/crop', input),
  predictIrrigation: (input) => post('/predict/irrigation', input),
  // Hybrid vector + keyword search over the indexed ICAR / KVK PDFs (ml-service/rag).
  ragSearch: (query, k, minScore) => post('/rag/search', { query, k, minScore }, false, 6000),
}
