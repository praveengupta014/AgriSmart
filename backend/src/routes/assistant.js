import { Router } from 'express'
import { assistantReply } from '../data/demoData.js'
import { ah, httpError } from '../middleware/errors.js'
import { askAssistant, bedrockEnabled } from '../services/bedrockService.js'
import { citationsOf, retrieve } from '../services/rag.js'
import { addChat, listChat } from '../services/repo.js'

const r = Router()
const LANGS = ['hi', 'en', 'gu', 'mr', 'pa', 'raj']

r.post('/chat', ah(async (req, res) => {
  const message = String(req.body?.message ?? '').trim().slice(0, 1000)
  const lang = LANGS.includes(req.body?.lang) ? req.body.lang : 'hi'
  if (!message) throw httpError(400, 'message is required')
  const history = Array.isArray(req.body?.history) ? req.body.history.filter((m) => m?.text && ['user', 'assistant'].includes(m.role)) : []

  const { passages, retriever } = await retrieve(message)
  const answer = bedrockEnabled
    ? await askAssistant(message, lang, history.slice(0, -1), passages)
    : demoAnswer(message, lang, passages)
  await addChat(req.user.sub, lang, [
    { role: 'user', text: message, at: new Date().toISOString() },
    { role: 'assistant', text: answer.reply, sources: answer.sources, at: new Date().toISOString() },
  ])
  res.json({ ...answer, retriever, mode: bedrockEnabled ? 'bedrock' : 'demo' })
}))

// Without Bedrock there is no model to write an answer, so the assistant shows what it found:
// the curated demo answer when one matches (with the documents behind it), otherwise the most
// relevant document excerpts, quoted as they are.
function demoAnswer(message, lang, passages) {
  const canned = assistantReply(message, lang)
  const citations = citationsOf(passages).slice(0, 3)
  if (canned.grounded) return { ...canned, citations }
  if (!citations.length) return canned
  const en = lang === 'en'
  const intro = en
    ? 'Here is what the verified documents say (quoted as written):'
    : 'सत्यापित दस्तावेज़ों में यह लिखा है (अंश मूल अंग्रेज़ी में):'
  const body = citations.slice(0, 2).map((c) => `• ${c.excerpt}${c.excerpt.length >= 280 ? '…' : ''}\n  — ${c.title}, p. ${c.page}`).join('\n\n')
  const outro = en
    ? 'For advice on your own field, contact your nearest KVK or call 1800-180-1551.'
    : 'अपने खेत की सलाह के लिए नज़दीकी KVK से संपर्क करें या 1800-180-1551 पर कॉल करें।'
  return { reply: `${intro}\n\n${body}\n\n${outro}`, sources: [...new Set(citations.map((c) => c.title))], citations, grounded: true }
}

// Voice: the browser does speech-to-text today (Web Speech API) and posts the transcript here.
// Swap in Amazon Transcribe (streaming) + Polly for languages they support — check per language.
r.post('/voice', (_req, res) => res.status(501).json({ error: 'Server-side voice not configured; send the transcript to /assistant/chat.' }))

r.get('/history', ah(async (req, res) => res.json({ messages: await listChat(req.user.sub, 100) })))

export default r
