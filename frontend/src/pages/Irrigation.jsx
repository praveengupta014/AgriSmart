import { Clock, Droplets, Hand, Loader2, Radio, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cropName, Meter, PageHeader, SourceBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../services/api.js'

const DECISION = {
  yes: ['Irrigate now', 'अभी सिंचाई करें', 'bg-lime-400'],
  soon: ['Irrigate in 1–2 days', '1–2 दिन में सिंचाई करें', 'bg-lime-200'],
  wait: ['Wait for rain', 'बारिश का इंतज़ार करें', 'bg-harvest-100'],
  no: ['No irrigation needed', 'सिंचाई की ज़रूरत नहीं', 'bg-mist'],
}

export default function Irrigation() {
  const { t, lang } = useApp()
  const L = (o) => (lang === 'en' ? o.en : o.hi)
  const [form, setForm] = useState({ moisture: 18, temperature: 26, humidity: 45, rainForecast: 0, crop: 'wheat', stage: 'vegetative', soil: 'black' })
  const [sensor, setSensor] = useState(false)
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState(() => JSON.parse(localStorage.getItem('agri.irrlog') ?? '[]'))

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // Simulated IoT soil-moisture sensor (blueprint: optional hardware; simulate for demo)
  useEffect(() => {
    if (!sensor) return
    const id = setInterval(() => setForm((f) => ({ ...f, moisture: Math.max(8, Math.min(40, Number(f.moisture) + (Math.random() - 0.55) * 2)).toFixed(1) })), 1500)
    return () => clearInterval(id)
  }, [sensor])

  const predict = async () => {
    setBusy(true)
    setRes(await api.irrigation(form))
    setBusy(false)
  }

  const save = () => {
    const entry = { date: new Date().toISOString(), crop: form.crop, amountMm: res.amountMm, decision: res.decision, manual: true }
    const next = [entry, ...log].slice(0, 20)
    setLog(next)
    localStorage.setItem('agri.irrlog', JSON.stringify(next))
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t('irrigation.title')} sub={lang === 'en' ? 'Soil moisture + forecast rain + crop stage → when and how much to water. Advisory only — AgriSmart never switches a pump on by itself.' : 'मिट्टी की नमी + बारिश का अनुमान + फसल अवस्था → कब और कितना पानी दें। केवल सलाह — AgriSmart ख़ुद कभी पंप नहीं चलाता।'} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between rounded-2xl bg-mist p-4">
            <div>
              <p className="flex items-center gap-2 font-semibold"><Radio className={`h-4 w-4 ${sensor ? 'text-lime-500' : 'text-ink/40'}`} />{lang === 'en' ? 'Soil sensor (IoT)' : 'मिट्टी सेंसर (IoT)'}</p>
              <p className="text-xs text-ink/55">{sensor ? (lang === 'en' ? 'Simulated live reading via AWS IoT Core' : 'AWS IoT Core से सिम्युलेटेड लाइव रीडिंग') : (lang === 'en' ? 'Manual entry' : 'हाथ से दर्ज करें')}</p>
            </div>
            <button onClick={() => setSensor(!sensor)} role="switch" aria-checked={sensor} className={`relative h-7 w-12 rounded-full transition ${sensor ? 'bg-lime-500' : 'bg-cream-200'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${sensor ? 'left-6' : 'left-1'}`} />
            </button>
          </div>

          <div className="mt-5">
            <div className="flex justify-between"><label className="label" htmlFor="m">{lang === 'en' ? 'Soil moisture' : 'मिट्टी की नमी'}</label><b>{form.moisture}%</b></div>
            <input id="m" type="range" min="5" max="45" step="0.5" value={form.moisture} onChange={set('moisture')} disabled={sensor} className="w-full accent-lime-500" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Field label={lang === 'en' ? 'Temperature °C' : 'तापमान °C'}><input className="input" type="number" value={form.temperature} onChange={set('temperature')} /></Field>
            <Field label={lang === 'en' ? 'Humidity %' : 'नमी %'}><input className="input" type="number" value={form.humidity} onChange={set('humidity')} /></Field>
            <Field label={lang === 'en' ? 'Rain next 48 h (mm)' : '48 घंटे बारिश (मिमी)'}><input className="input" type="number" value={form.rainForecast} onChange={set('rainForecast')} /></Field>
            <Field label={t('doctor.crop')}>
              <select className="input" value={form.crop} onChange={set('crop')}>
                {['wheat', 'mustard', 'gram', 'rice', 'cotton', 'maize', 'soybean', 'vegetables'].map((c) => <option key={c} value={c}>{cropName(c, lang)}</option>)}
              </select>
            </Field>
            <Field label={lang === 'en' ? 'Growth stage' : 'फसल अवस्था'}>
              <select className="input" value={form.stage} onChange={set('stage')}>
                {['initial', 'vegetative', 'flowering', 'maturity'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label={lang === 'en' ? 'Soil type' : 'मिट्टी का प्रकार'}>
              <select className="input" value={form.soil} onChange={set('soil')}>
                {['sandy', 'loamy', 'clay', 'black'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <button onClick={predict} disabled={busy} className="btn-leaf mt-5 w-full justify-center py-3 text-base">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Droplets className="h-4 w-4" />} {lang === 'en' ? 'Check irrigation need' : 'सिंचाई की ज़रूरत जांचें'}
          </button>
        </section>

        <section className="card p-6">
          {!res ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-ink/50">
              <Droplets className="h-12 w-12 text-lime-400" />
              <p>{lang === 'en' ? 'Enter readings and check.' : 'रीडिंग भरें और जांचें।'}</p>
            </div>
          ) : (
            <>
              <div className="flex justify-between"><span className="text-sm text-ink/55">{lang === 'en' ? 'Recommendation' : 'सलाह'}</span><SourceBadge source={res._source} /></div>
              <div className={`mt-3 rounded-3xl p-6 ${DECISION[res.decision][2]}`}>
                <p className="font-display text-4xl font-semibold">{lang === 'en' ? DECISION[res.decision][0] : DECISION[res.decision][1]}</p>
                {res.amountMm > 0 && (
                  <p className="mt-2 text-lg">~{res.amountMm} mm · {Math.round(res.litresPerAcre / 1000)}k L/acre</p>
                )}
                <p className="mt-2 flex items-center gap-1.5 text-sm"><Clock className="h-4 w-4" />{lang === 'en' ? `Best time: ${res.bestTime.replace('-', ' ')}` : `सही समय: ${res.bestTime === 'evening' ? 'शाम' : 'सुबह जल्दी'}`}</p>
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-sm"><span>{t('doctor.confidence')}</span><b>{Math.round(res.confidence * 100)}%</b></div>
                <Meter value={res.confidence} />
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-ink/50">{lang === 'en' ? 'Why' : 'क्यों'}</p>
              <ul className="mt-2 space-y-2 text-sm">{res.reasons.map((r, i) => <li key={i} className="flex gap-2"><span className="text-lime-500">●</span>{L(r)}</li>)}</ul>
              <p className="mt-3 text-xs text-ink/50">Crop water use (ETc): {res.etcMmPerDay} mm/day</p>
              <div className="mt-5 flex items-center gap-3">
                <button onClick={save} className="btn-ghost"><Hand className="h-4 w-4" />{lang === 'en' ? 'I irrigated — log it' : 'सिंचाई की — दर्ज करें'}</button>
                <span className="flex items-center gap-1 text-xs text-ink/50"><ShieldCheck className="h-4 w-4" />Manual override always</span>
              </div>
            </>
          )}
        </section>
      </div>

      {log.length > 0 && (
        <section className="card mt-5 p-6">
          <h2 className="font-display text-xl font-semibold">{lang === 'en' ? 'Irrigation log' : 'सिंचाई रिकॉर्ड'}</h2>
          <ul className="mt-3 divide-y divide-cream-200 text-sm">
            {log.map((l) => (
              <li key={l.date} className="flex justify-between py-2.5">
                <span>{cropName(l.crop, lang)} · {l.amountMm} mm</span>
                <span className="text-ink/55">{new Date(l.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Field({ label, children }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>
}
