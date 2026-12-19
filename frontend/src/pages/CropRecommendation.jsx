import { Info, Loader2, Sprout } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Meter, PageHeader, SourceBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../services/api.js'

const FIELDS = [
  ['N', 'Nitrogen (kg/ha)', 'नाइट्रोजन (kg/ha)', 0, 140, 1],
  ['P', 'Phosphorus (kg/ha)', 'फ़ॉस्फ़ोरस (kg/ha)', 5, 145, 1],
  ['K', 'Potassium (kg/ha)', 'पोटाश (kg/ha)', 5, 205, 1],
  ['temperature', 'Temperature (°C)', 'तापमान (°C)', 8, 44, 0.5],
  ['humidity', 'Humidity (%)', 'नमी (%)', 14, 100, 1],
  ['ph', 'Soil pH', 'मिट्टी pH', 3.5, 9.5, 0.1],
  ['rainfall', 'Rainfall (mm)', 'बारिश (mm)', 20, 300, 1],
]

export default function CropRecommendation() {
  const { t, lang } = useApp()
  const [form, setForm] = useState({ N: 80, P: 45, K: 40, temperature: 28, humidity: 65, ph: 6.8, rainfall: 120 })
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)

  // Pre-fill from the farmer's latest soil test
  useEffect(() => {
    api.getFarms().then((r) => {
      const s = r.farms[0]?.soil
      if (s) setForm((f) => ({ ...f, N: s.N, P: s.P, K: Math.min(205, s.K), ph: s.ph }))
    })
  }, [])

  const go = async (e) => {
    e.preventDefault()
    setBusy(true)
    setRes(await api.recommend(form))
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t('rec.title')} sub={t('rec.sub')} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <form onSubmit={go} className="card space-y-4 p-6">
          {FIELDS.map(([k, en, hi, min, max, step]) => (
            <div key={k}>
              <div className="flex items-center justify-between">
                <label className="label" htmlFor={k}>{lang === 'en' ? en : hi}</label>
                <input type="number" value={form[k]} min={min} max={max} step={step} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="w-20 rounded-lg border border-cream-200 px-2 py-1 text-right text-sm" aria-label={en} />
              </div>
              <input id={k} type="range" min={min} max={max} step={step} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="w-full accent-lime-500" />
            </div>
          ))}
          <button disabled={busy} className="btn-leaf w-full justify-center py-3 text-base">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sprout className="h-4 w-4" />} {t('rec.go')}
          </button>
        </form>

        <section className="card p-6">
          {!res ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-ink/50">
              <img src="/images/farmer-sowing.jpg" alt="" className="h-48 w-full rounded-2xl object-cover" />
              <p>{lang === 'en' ? 'Values are pre-filled from your latest soil test.' : 'आंकड़े आपकी पिछली मिट्टी जांच से भरे गए हैं।'}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">{lang === 'en' ? 'Suitable crops' : 'उपयुक्त फसलें'}</h2>
                <SourceBadge source={res._source} />
              </div>
              <ol className="mt-5 space-y-4">
                {res.recommendations.map((r, i) => (
                  <li key={r.crop} className={`rounded-3xl p-5 ${i === 0 ? 'bg-lime-100' : 'bg-mist'}`}>
                    <div className="flex items-baseline justify-between">
                      <p className="font-display text-2xl font-semibold capitalize">{i + 1}. {lang === 'en' ? r.crop : r.nameHi}</p>
                      <p className="text-lg font-semibold">{r.suitability}%</p>
                    </div>
                    <div className="mt-2"><Meter value={r.suitability / 100} /></div>
                    <p className="mt-3 text-sm text-ink/70">
                      <b>{lang === 'en' ? 'Matches' : 'मेल खाता'}:</b> {r.matches.map((m) => (lang === 'en' ? m.en : m.hi)).join(', ')}
                    </p>
                    {r.gaps.length > 0 && (
                      <p className="mt-1 text-sm text-ink/70">
                        <b>{lang === 'en' ? 'Watch' : 'ध्यान दें'}:</b>{' '}
                        {r.gaps.map((g) => `${lang === 'en' ? g.en : g.hi} ${g.direction === 'high' ? '↑' : '↓'} (${lang === 'en' ? 'ideal' : 'आदर्श'} ~${g.ideal})`).join(', ')}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
              <p className="mt-5 flex gap-2 text-xs text-ink/55"><Info className="h-4 w-4 shrink-0" />
                {lang === 'en' ? 'Model suitability scores, not guaranteed yield. Check seed availability and local season with your KVK.' : 'यह मॉडल का उपयुक्तता स्कोर है, पैदावार की गारंटी नहीं। बीज और मौसम के बारे में KVK से पुष्टि करें।'}
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
