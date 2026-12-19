import { PASSAGES } from '../data/knowledge.js'

// Lightweight lexical retrieval for the demo. Production: Bedrock Knowledge Bases (Retrieve API)
// with multilingual embeddings so Hindi questions match English passages semantically.
const tokenize = (s) => s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1)

export function retrieve(question, k = 3) {
  const q = new Set(tokenize(question))
  const ql = question.toLowerCase()
  return PASSAGES
    .map((p) => {
      let score = 0
      for (const t of p.tags) if (ql.includes(t.toLowerCase())) score += 3
      for (const w of tokenize(p.text)) if (q.has(w)) score += 0.2
      return { ...p, score }
    })
    .filter((p) => p.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
}
