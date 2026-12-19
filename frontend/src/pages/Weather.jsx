import { AlertTriangle, CheckCircle2, CloudRain, Droplets, Info, Wind } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Bar, CartesianGrid, Line, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader, SourceBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../services/api.js'
import { describeCode } from '../services/weatherRules.js'

export default function Weather() {
  const { t, lang } = useApp()
  const [farms, setFarms] = useState([])
  const [farmId, setFarmId] = useState(null)
  const [w, setW] = useState(null)

  useEffect(() => { api.getFarms().then((r) => { setFarms(r.farms); setFarmId(r.farms[0]?.id) }) }, [])
  useEffect(() => {
    const f = farms.find((x) => x.id === farmId)
    if (f) { setW(null); api.weather(f.lat, f.lon).then(setW) }
  }, [farmId, farms])

  const L = (o) => (lang === 'en' ? o.en : o.hi)
  const chart = w?.daily.map((d) => ({ day: new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' }), max: d.max, min: d.min, rain: d.rain, prob: d.rainProb }))
  const icon = { warning: AlertTriangle, danger: AlertTriangle, info: Info, good: CheckCircle2 }
  const tone = { warning: 'bg-harvest-100', danger: 'bg-red-50', info: 'bg-white', good: 'bg-lime-100' }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={t('weather.title')}
        sub={lang === 'en' ? 'Forecast for your farm, turned into spraying, irrigation and harvest advice.' : 'आपके खेत का पूर्वानुमान — छिड़काव, सिंचाई और कटाई की सलाह के साथ।'}
        right={
          <select className="input w-auto" value={farmId ?? ''} onChange={(e) => setFarmId(e.target.value)} aria-label="Farm">
            {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        }
      />
      {!w ? <p className="text-ink/50">{t('common.loading')}</p> : (
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="card p-6 lg:col-span-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <span className="text-6xl">{describeCode(w.current.code, lang).icon}</span>
                <div>
                  <p className="font-display text-6xl font-semibold">{Math.round(w.current.temp)}°C</p>
                  <p className="text-ink/60">{describeCode(w.current.code, lang).label}</p>
                </div>
              </div>
              <SourceBadge source={w._source} provider={w.provider} at={w.fetchedAt} />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
              <Stat icon={Droplets} label={lang === 'en' ? 'Humidity' : 'नमी'} value={`${w.current.humidity}%`} />
              <Stat icon={Wind} label={lang === 'en' ? 'Wind' : 'हवा'} value={`${Math.round(w.current.wind)} km/h`} />
              <Stat icon={CloudRain} label={lang === 'en' ? 'Rain (7 d)' : 'बारिश (7 दिन)'} value={`${w.daily.reduce((s, d) => s + (d.rain ?? 0), 0).toFixed(0)} mm`} />
            </div>
            <div className="mt-6 h-64">
              <ResponsiveContainer>
                <ComposedChart data={chart} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid stroke="#ece8da" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis yAxisId="t" tickLine={false} axisLine={false} fontSize={12} unit="°" />
                  <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} fontSize={12} unit="mm" />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #ece8da' }} />
                  <Bar yAxisId="r" dataKey="rain" name="Rain (mm)" fill="#b4db74" radius={[6, 6, 0, 0]} />
                  <Line yAxisId="t" dataKey="max" name="Max °C" stroke="#e0a100" strokeWidth={2.5} dot={false} />
                  <Line yAxisId="t" dataKey="min" name="Min °C" stroke="#235236" strokeWidth={2.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="font-display text-xl font-semibold">{lang === 'en' ? 'Farming alerts' : 'खेती अलर्ट'}</h2>
            <ul className="mt-4 space-y-3">
              {w.alerts.map((a, i) => {
                const I = icon[a.level]
                return (
                  <li key={i} className={`flex gap-3 rounded-2xl border border-cream-200 p-3 text-sm ${tone[a.level]}`}>
                    <I className="mt-0.5 h-4 w-4 shrink-0" />
                    <div><p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">{a.type}</p>{L(a)}</div>
                  </li>
                )
              })}
              {w.alerts.length === 0 && <li className="text-sm text-ink/55">{lang === 'en' ? 'No alerts. Normal conditions.' : 'कोई अलर्ट नहीं। मौसम सामान्य है।'}</li>}
            </ul>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-3 lg:grid-cols-7">
            {w.daily.map((d) => {
              const c = describeCode(d.code, lang)
              return (
                <div key={d.date} className="card p-4 text-center">
                  <p className="text-sm font-semibold">{new Date(d.date).toLocaleDateString(lang === 'en' ? 'en-IN' : 'hi-IN', { weekday: 'short', day: 'numeric' })}</p>
                  <p className="my-2 text-3xl">{c.icon}</p>
                  <p className="text-xs text-ink/55">{c.label}</p>
                  <p className="mt-2 font-semibold">{Math.round(d.max)}° <span className="font-normal text-ink/45">{Math.round(d.min)}°</span></p>
                  <p className="text-xs text-lime-500">💧 {d.rainProb ?? 0}% · {d.rain?.toFixed(0)} mm</p>
                </div>
              )
            })}
          </section>
        </div>
      )}
    </div>
  )
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-mist p-3">
      <p className="flex items-center gap-1.5 text-ink/55"><Icon className="h-4 w-4" />{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  )
}

