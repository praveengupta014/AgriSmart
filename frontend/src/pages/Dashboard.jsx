import { AlertTriangle, ArrowUpRight, Bell, CheckCircle2, Droplets, MessageCircle, Scan, Sprout, Thermometer, Wind } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cropName, Meter, SourceBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../services/api.js'
import { describeCode } from '../services/weatherRules.js'

export default function Dashboard() {
  const { t, lang, user } = useApp()
  const [farms, setFarms] = useState(null)
  const [weather, setWeather] = useState(null)
  const [scans, setScans] = useState([])

  useEffect(() => {
    api.getFarms().then((r) => {
      setFarms(r.farms)
      const f = r.farms[0]
      if (f) api.weather(f.lat, f.lon).then(setWeather)
    })
    api.scanHistory().then((r) => setScans(r.scans))
  }, [])

  const farm = farms?.[0]
  const now = weather && describeCode(weather.current.code, lang)
  const L = (o) => (lang === 'en' ? o.en : o.hi)

  return (
    <div className="mx-auto max-w-7xl">
      <p className="text-ink/60">{t('common.greeting')}, {user?.name?.split(' ')[0]} 👋</p>
      <h1 className="h-serif mt-1 text-3xl sm:text-5xl">{t('dash.overview')}</h1>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {/* Weather hero */}
        <section className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white lg:col-span-2">
          <img src="/images/tea-hills.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <p className="text-sm text-white/70">{t('dash.weather')} · {farm?.district ?? '—'}</p>
              {weather && <SourceBadge source={weather._source} provider={weather.provider} at={weather.fetchedAt} />}
            </div>
            {weather ? (
              <>
                <div className="mt-4 flex items-end gap-4">
                  <span className="text-6xl">{now.icon}</span>
                  <div>
                    <p className="font-display text-6xl font-semibold">{Math.round(weather.current.temp)}°</p>
                    <p className="text-white/75">{now.label}</p>
                  </div>
                  <div className="ml-auto hidden gap-6 text-sm sm:flex">
                    <span className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-lime-300" />{weather.current.humidity}%</span>
                    <span className="flex items-center gap-1.5"><Wind className="h-4 w-4 text-lime-300" />{Math.round(weather.current.wind)} km/h</span>
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-7 gap-2">
                  {weather.daily.map((d) => (
                    <div key={d.date} className="rounded-2xl bg-white/10 p-2 text-center backdrop-blur">
                      <p className="text-[11px] text-white/60">{new Date(d.date).toLocaleDateString(lang === 'en' ? 'en-IN' : 'hi-IN', { weekday: 'short' })}</p>
                      <p className="my-1 text-xl">{describeCode(d.code, lang).icon}</p>
                      <p className="text-xs font-semibold">{Math.round(d.max)}°</p>
                      <p className="text-[10px] text-lime-300">{d.rainProb ?? 0}%</p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-10 text-white/60">{t('common.loading')}</p>
            )}
          </div>
        </section>

        {/* Alerts */}
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Bell className="h-5 w-5 text-lime-500" />{t('dash.alerts')}</h2>
          <ul className="mt-4 space-y-3">
            {(weather?.alerts ?? []).map((a, i) => (
              <li key={i} className={`flex gap-3 rounded-2xl p-3 text-sm ${a.level === 'good' ? 'bg-lime-100' : a.level === 'danger' ? 'bg-red-50' : 'bg-harvest-100'}`}>
                {a.level === 'good' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-500" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-harvest-500" />}
                {L(a)}
              </li>
            ))}
            {scans.filter((s) => s.disease).slice(0, 1).map((s) => (
              <li key={s.id} className="flex gap-3 rounded-2xl bg-mist p-3 text-sm">
                <Scan className="mt-0.5 h-4 w-4 shrink-0" />
                {lang === 'en' ? `Last scan: ${s.disease} on ${cropName(s.crop, lang)} — re-check in 5 days.` : `पिछली जांच: ${cropName(s.crop, lang)} में ${s.diseaseHi} — 5 दिन बाद दोबारा जांचें।`}
              </li>
            ))}
          </ul>
        </section>

        {/* Quick actions */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-3">
          {[
            ['/crop-doctor', Scan, t('nav.cropDoctor'), 'bg-lime-400'],
            ['/assistant', MessageCircle, t('nav.assistant'), 'bg-white'],
            ['/irrigation', Droplets, t('nav.irrigation'), 'bg-white'],
            ['/crop-recommendation', Sprout, t('nav.recommend'), 'bg-white'],
          ].map(([to, Icon, label, bg]) => (
            <Link key={to} to={to} className={`group flex items-center justify-between rounded-2xl ${bg} border border-cream-200 p-4 font-semibold transition hover:-translate-y-0.5`}>
              <span className="flex items-center gap-3"><Icon className="h-5 w-5" />{label}</span>
              <ArrowUpRight className="h-4 w-4 opacity-50 group-hover:opacity-100" />
            </Link>
          ))}
        </section>

        {/* Farms & crops */}
        <section className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">{t('dash.farms')} · {t('dash.crops')}</h2>
            <Link to="/farms" className="text-sm font-semibold text-lime-500">{t('common.viewAll')}</Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(farms ?? []).map((f) => (
              <div key={f.id} className="rounded-2xl bg-mist p-4">
                <p className="font-semibold">{f.name}</p>
                <p className="text-xs text-ink/55">{f.areaAcres} acre · {f.soilType} soil · {f.irrigationSource}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {f.crops.map((c) => (
                    <span key={c.crop} className="rounded-full bg-white px-3 py-1 text-xs font-semibold">
                      🌱 {cropName(c.crop, lang)} · <span className="font-normal text-ink/60">{c.stage}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Soil health */}
        <section className="card p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Thermometer className="h-5 w-5 text-lime-500" />{t('dash.soil')}</h2>
          {farm && (
            <div className="mt-4 space-y-4 text-sm">
              {[
                ['N', farm.soil.N, 140, 'kg/ha'],
                ['P', farm.soil.P, 80, 'kg/ha'],
                ['K', farm.soil.K, 300, 'kg/ha'],
                ['pH', farm.soil.ph, 14, ''],
                [lang === 'en' ? 'Moisture' : 'नमी', farm.soil.moisture, 50, '%'],
              ].map(([k, v, max, u]) => (
                <div key={k}>
                  <div className="mb-1 flex justify-between"><span className="font-semibold">{k}</span><span className="text-ink/60">{v} {u}</span></div>
                  <Meter value={v / max} tone={k === 'N' && v < 80 ? 'harvest' : 'leaf'} />
                </div>
              ))}
              <p className="text-xs text-ink/50">{lang === 'en' ? 'Soil test' : 'मिट्टी जांच'}: {farm.soil.testedOn} · {farm.soil.source}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
