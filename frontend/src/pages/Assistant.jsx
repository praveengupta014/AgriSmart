import { ArrowUpRight, BadgeCheck, FileText, Leaf, Loader2, Mic, MicOff, Send, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LanguageSwitcher } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { speak, useSpeechRecognition } from '../hooks/useSpeech.js'
import { api } from '../services/api.js'

const SUGGESTIONS = {
  en: ['My tomato leaves are turning yellow, what should I do?', 'When should I irrigate wheat?', 'Aphids on mustard — what to do?', 'Where can I sell gram at a better price?'],
  hi: ['मेरी टमाटर की फसल के पत्ते पीले हो रहे हैं, क्या करूं?', 'गेहूं में सिंचाई कब करें?', 'सरसों में माहू लगा है, क्या करें?', 'चना कहां अच्छे भाव में बिकेगा?'],
}

export default function Assistant() {
  const { t, lang, speechLang } = useApp()
  const [params] = useSearchParams()
  const [messages, setMessages] = useState(() => JSON.parse(localStorage.getItem('agri.chat') ?? '[]'))
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const { listening, supported, start, stop } = useSpeechRecognition(speechLang)
  const endRef = useRef(null)
  const autoStarted = useRef(false)

  useEffect(() => { localStorage.setItem('agri.chat', JSON.stringify(messages.slice(-40))) ; endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (msg, viaVoice = false) => {
    const q = msg.trim()
    if (!q || busy) return
    setText('')
    const next = [...messages, { role: 'user', text: q, voice: viaVoice }]
    setMessages(next)
    setBusy(true)
    const r = await api.chat(q, lang, next.slice(-8))
    setMessages((m) => [...m, { role: 'assistant', text: r.reply, sources: r.sources, citations: r.citations, action: r.action, grounded: r.grounded, source: r._source }])
    setBusy(false)
    if (viaVoice) speak(r.reply, speechLang)
  }

  const mic = () => (listening ? stop() : start((said) => send(said, true)))

  useEffect(() => {
    if (params.get('voice') && supported && !autoStarted.current) { autoStarted.current = true; mic() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported])

  const sugg = SUGGESTIONS[lang === 'en' ? 'en' : 'hi']

  return (
    <div className="mx-auto flex h-[calc(100dvh-9rem)] max-w-4xl flex-col lg:h-[calc(100dvh-7rem)]">
      <div className="flex items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-lime-400"><Leaf className="h-5 w-5" /></span>
          <div>
            <h1 className="font-display text-2xl font-semibold">{t('assistant.title')}</h1>
            <p className="text-xs text-lime-500">● {lang === 'en' ? 'Answers grounded in verified sources' : 'सत्यापित स्रोतों पर आधारित जवाब'}</p>
          </div>
        </div>
        <LanguageSwitcher compact />
      </div>

      <div className="card flex-1 overflow-y-auto p-4 sm:p-6">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="h-serif text-3xl">{lang === 'en' ? <>Ask me <em>anything</em></> : <>कुछ भी <em>पूछें</em></>}</p>
            <p className="mt-2 text-ink/55">{lang === 'en' ? 'Tap the mic and speak, or pick a question.' : 'माइक दबाकर बोलें, या कोई सवाल चुनें।'}</p>
            <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
              {sugg.map((s) => (
                <button key={s} onClick={() => send(s)} className="rounded-full border border-cream-200 bg-mist px-4 py-2 text-sm hover:border-lime-400">{s}</button>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-col gap-4">
          {messages.map((m, i) =>
            m.role === 'user' ? (
              <div key={i} className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-ink px-4 py-3 text-white">
                {m.voice && <p className="flex items-center gap-1 text-[11px] text-white/55"><Mic className="h-3 w-3" /> voice</p>}
                {m.text}
              </div>
            ) : (
              <div key={i} className="max-w-[90%] rounded-3xl rounded-bl-md bg-mist px-4 py-3">
                <p className="whitespace-pre-line">{m.text}</p>
                {m.citations?.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/50">{lang === 'en' ? 'From documents' : 'दस्तावेज़ों से'}</p>
                    {m.citations.map((c) => (
                      <a key={c.url} href={c.url} target="_blank" rel="noopener noreferrer" title={c.excerpt}
                        className="flex items-start gap-1.5 rounded-xl bg-white/70 px-3 py-2 text-xs hover:bg-white">
                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-500" />
                        <span><b>{c.title}</b>, {lang === 'en' ? 'page' : 'पृष्ठ'} {c.page}<span className="block text-ink/50">{c.publisher}</span></span>
                        <ArrowUpRight className="ml-auto mt-0.5 h-3.5 w-3.5 shrink-0 text-ink/40" />
                      </a>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-cream-200 pt-3">
                  {m.sources?.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 rounded-full bg-lime-100 px-2.5 py-1 text-[11px] font-semibold"><BadgeCheck className="h-3 w-3 text-lime-500" />{s}</span>
                  ))}
                  {m.action && (
                    <Link to={m.action} className="inline-flex items-center gap-1 rounded-full bg-lime-400 px-2.5 py-1 text-[11px] font-semibold">{lang === 'en' ? 'Open' : 'खोलें'} <ArrowUpRight className="h-3 w-3" /></Link>
                  )}
                  <button onClick={() => speak(m.text, speechLang)} className="ml-auto inline-flex items-center gap-1 text-xs text-ink/60 hover:text-ink" aria-label={t('assistant.speak')}>
                    <Volume2 className="h-4 w-4" /> {t('assistant.speak')}
                  </button>
                </div>
              </div>
            ),
          )}
          {busy && <div className="flex items-center gap-2 text-sm text-ink/50"><Loader2 className="h-4 w-4 animate-spin" /> …</div>}
          <div ref={endRef} />
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(text) }} className="mt-4 flex items-center gap-2 rounded-full border border-cream-200 bg-white p-1.5 pl-5">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={listening ? t('assistant.listening') : t('assistant.placeholder')}
          className="flex-1 bg-transparent py-2 outline-none"
          aria-label={t('assistant.placeholder')}
        />
        {text && <button className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white" aria-label="Send"><Send className="h-5 w-5" /></button>}
        <button type="button" onClick={mic} disabled={!supported} title={supported ? t('common.askVoice') : 'Voice input needs Chrome or Edge'}
          className={`grid h-12 w-12 place-items-center rounded-full ${listening ? 'pulse-ring bg-red-500 text-white' : 'bg-lime-400'} disabled:opacity-40`} aria-label={t('common.askVoice')}>
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>
      </form>
    </div>
  )
}
