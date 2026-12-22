import { PASSAGES } from '../data/knowledge.js'
import { ml } from './mlService.js'

// Retrieval for the assistant.
// 1. RAG: hybrid search (pgvector + Postgres full text) over ICAR / KVK / NIPHM PDFs, through the
//    ML service. Each passage carries its document, page and link, so answers can cite them.
// 2. Fallback when the knowledge base is not reachable: lexical match over the curated passages
//    in data/knowledge.js, so the assistant still works locally and in demo mode.

// Cosine similarity below which a passage is treated as unrelated. Measured on a 14-question
// Hindi/English eval set: weakest on-topic answer 0.49, strongest off-topic question 0.475.
// The margin is small: re-check it when documents or the embedding model change.
const MIN_SCORE = Number(process.env.RAG_MIN_SCORE ?? 0.48)

const tokenize = (s) => s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1)

function retrieveCurated(question, k) {
  const q = new Set(tokenize(question))
  const ql = question.toLowerCase()
  return PASSAGES
    .map((p) => {
      let score = 0
      for (const t of p.tags) if (ql.includes(t.toLowerCase())) score += 3
      for (const w of tokenize(p.text)) if (q.has(w)) score += 0.2
      return { ...p, score, kind: 'curated' }
    })
    .filter((p) => p.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
}

/**
 * @returns {Promise<{ passages: object[], retriever: 'rag' | 'curated' }>}
 *   passage: { id, source, text, title?, page?, url?, score, kind }
 */
export async function retrieve(question, k = 5) {
  try {
    const { hits } = await ml.ragSearch(question, k, MIN_SCORE)
    return {
      retriever: 'rag',
      passages: hits.map((h) => ({
        id: h.id, source: `${h.title}, p. ${h.page}`, title: h.title, publisher: h.publisher,
        page: h.page, url: h.url, text: h.text, score: h.score, kind: 'document',
      })),
    }
  } catch {
    return { retriever: 'curated', passages: retrieveCurated(question, Math.min(k, 3)) }
  }
}

/** Links for the UI: PDF opened at the cited page. */
export const citationsOf = (passages) => {
  const seen = new Set()
  return passages
    .filter((p) => p.kind === 'document' && !seen.has(`${p.url}#${p.page}`) && seen.add(`${p.url}#${p.page}`))
    .map((p) => ({ title: p.title, publisher: p.publisher, page: p.page, url: `${p.url}#page=${p.page}`, excerpt: p.text.slice(0, 280) }))
}
