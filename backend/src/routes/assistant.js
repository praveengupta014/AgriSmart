import { Router } from 'express'
import { assistantReply } from '../data/demoData.js'
import { ah, httpError } from '../middleware/errors.js'
import { askAssistant, bedrockEnabled } from '../services/bedrockService.js'
import { addChat, listChat } from '../services/repo.js'

const r = Router()
const LANGS = ['hi', 'en', 'gu', 'mr', 'pa', 'raj']

r.post('/chat', ah(async (req, res) => {
  const message = String(req.body?.message ?? '').trim().slice(0, 1000)
  const lang = LANGS.includes(req.body?.lang) ? req.body.lang : 'hi'
  if (!message) throw httpError(400, 'message is required')
  const history = Array.isArray(req.body?.history) ? req.body.history.filter((m) => m?.text && ['user', 'assistant'].includes(m.role)) : []

  const answer = bedrockEnabled ? await askAssistant(message, lang, history.slice(0, -1)) : assistantReply(message, lang)
  await addChat(req.user.sub, lang, [
    { role: 'user', text: message, at: new Date().toISOString() },
    { role: 'assistant', text: answer.reply, sources: answer.sources, at: new Date().toISOString() },
  ])
  res.json({ ...answer, mode: bedrockEnabled ? 'bedrock' : 'demo' })
}))

// Voice: the browser does speech-to-text today (Web Speech API) and posts the transcript here.
// Swap in Amazon Transcribe (streaming) + Polly for languages they support — check per language.
r.post('/voice', (_req, res) => res.status(501).json({ error: 'Server-side voice not configured; send the transcript to /assistant/chat.' }))

r.get('/history', ah(async (req, res) => res.json({ messages: await listChat(req.user.sub, 100) })))

export default r
