import { AnthropicBedrockMantle } from '@anthropic-ai/bedrock-sdk'
import { config } from '../config/env.js'
import { citationsOf } from './rag.js'

// Claude on Amazon Bedrock via the Messages-API (Mantle) client. Credentials come from the
// standard AWS chain (ECS task role in production, AWS profile locally).
const client = config.bedrock.enabled ? new AnthropicBedrockMantle({ awsRegion: config.bedrock.region }) : null

export const bedrockEnabled = Boolean(client)

const LANG_NAME = { hi: 'Hindi', en: 'English', gu: 'Gujarati', mr: 'Marathi', pa: 'Punjabi', raj: 'Rajasthani (Marwari), or simple Hindi if unsure' }

const SYSTEM = `You are AgriSmart AI, a farming assistant for small and marginal farmers in India.

How to answer:
- Use only the facts in the <passages> provided with each question. They are excerpts from ICAR, KVK and Government of India documents, mostly in English: translate what you use, and ignore passages that are not about the question. If they don't cover the question, say you don't have verified guidance and suggest the farmer contact their Krishi Vigyan Kendra or the Kisan Call Centre (1800-180-1551). Never invent pesticide names, doses or prices.
- Reply in the language you are told to use, in simple words a farmer with little schooling understands. Keep it short: one sentence on likely causes, then at most 4 numbered practical steps.
- Don't jump to a diagnosis from a description alone. When a photo would help, ask the farmer to upload one in Crop Doctor.
- For chemicals, tell the farmer to follow the label dose and confirm with the local agriculture officer.
- End with a line "SOURCES:" followed by the ids of the passages you used (such as P1, P3), comma-separated (or "none").`

/**
 * @param {string} question
 * @param {string} lang
 * @param {{role:'user'|'assistant', text:string}[]} history
 * @param {object[]} passages  from rag.retrieve()
 */
export async function askAssistant(question, lang, history = [], passages = []) {
  const tagged = passages.map((p, i) => ({ ...p, ref: `P${i + 1}` }))
  const context = tagged
    .map((p) => `<passage id="${p.ref}" source="${p.source}">${p.text}</passage>`)
    .join('\n')

  const messages = [
    ...history.slice(-6).map((m) => ({ role: m.role, content: m.text })),
    {
      role: 'user',
      content: `<passages>\n${context || '(no matching passages)'}\n</passages>\n\nAnswer in ${LANG_NAME[lang] ?? 'Hindi'}.\n\nFarmer's question: ${question}`,
    },
  ]
  // The API needs the first message to be from the user.
  while (messages.length && messages[0].role !== 'user') messages.shift()

  const response = await client.messages.create({
    model: config.bedrock.modelId,
    max_tokens: 4000,
    system: SYSTEM,
    output_config: { effort: 'low' }, // short chat answers; raise if quality needs it
    messages,
  })

  if (response.stop_reason === 'refusal') {
    return { reply: lang === 'en' ? 'I can’t help with that request. Please contact your local KVK.' : 'मैं इस सवाल में मदद नहीं कर सकता। कृपया अपने नज़दीकी KVK से संपर्क करें।', sources: [], grounded: false }
  }

  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n')
  const [body, srcLine = ''] = text.split(/\n?SOURCES:/)
  const usedIds = srcLine.split(',').map((s) => s.trim()).filter(Boolean)
  const used = tagged.filter((p) => usedIds.includes(p.ref))
  return {
    reply: body.trim(),
    sources: [...new Set(used.map((p) => p.source))],
    citations: citationsOf(used),
    grounded: used.length > 0,
    model: config.bedrock.modelId,
  }
}
