import { MapPin, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { cropName, PageHeader } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../services/api.js'

const EMPTY = { name: '', district: '', state: '', lat: '', lon: '', areaAcres: '', soilType: 'loamy', irrigationSource: 'Tube well', crop: 'wheat', N: '', P: '', K: '', ph: '' }

export default function Farms() {
  const { t, lang, user } = useApp()
  const [params] = useSearchParams()
  const [farms, setFarms] = useState([])
  const [adding, setAdding] = useState(params.get('new') === '1')
  const [form, setForm] = useState({ ...EMPTY, district: user?.district ?? '', state: user?.state ?? '' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  useEffect(() => { api.getFarms().then((r) => setFarms(r.farms)) }, [])

  const persist = (next) => { setFarms(next); api.saveFarms(next) }

  const locate = () => navigator.geolocation?.getCurrentPosition((p) => setForm((f) => ({ ...f, lat: p.coords.latitude.toFixed(4), lon: p.coords.longitude.toFixed(4) })))

  const add = (e) => {
    e.preventDefault()
    const farm = {
      id: `f${Date.now()}`, name: form.name, district: form.district, state: form.state,
      lat: Number(form.lat) || 24.88, lon: Number(form.lon) || 74.62, areaAcres: Number(form.areaAcres) || 1,
      soilType: form.soilType, irrigationSource: form.irrigationSource,
      crops: [{ crop: form.crop, stage: 'initial', sownOn: new Date().toISOString().slice(0, 10) }],
      soil: { N: Number(form.N) || 0, P: Number(form.P) || 0, K: Number(form.K) || 0, ph: Number(form.ph) || 7, moisture: 20, testedOn: new Date().toISOString().slice(0, 10), source: 'manual' },
    }
    persist([...farms, farm])
    setAdding(false)
    setForm(EMPTY)
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t('farms.title')} right={<button onClick={() => setAdding(true)} className="btn-leaf"><Plus className="h-4 w-4" />{lang === 'en' ? 'Add farm' : 'खेत जोड़ें'}</button>} />

      {adding && (
        <form onSubmit={add} className="card mb-5 grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between sm:col-span-2 lg:col-span-4">
            <h2 className="font-display text-xl font-semibold">{lang === 'en' ? 'New farm' : 'नया खेत'}</h2>
            <button type="button" onClick={() => setAdding(false)} aria-label="Close"><X className="h-5 w-5" /></button>
          </div>
          <F l="Farm name"><input className="input" value={form.name} onChange={set('name')} required /></F>
          <F l="District"><input className="input" value={form.district} onChange={set('district')} required /></F>
          <F l="State"><input className="input" value={form.state} onChange={set('state')} /></F>
          <F l="Area (acres)"><input className="input" type="number" step="0.1" value={form.areaAcres} onChange={set('areaAcres')} /></F>
          <F l="Latitude"><input className="input" value={form.lat} onChange={set('lat')} /></F>
          <F l="Longitude"><input className="input" value={form.lon} onChange={set('lon')} /></F>
          <div className="flex items-end"><button type="button" onClick={locate} className="btn-ghost w-full"><MapPin className="h-4 w-4" />Use my location</button></div>
          <F l="Soil type"><select className="input" value={form.soilType} onChange={set('soilType')}>{['sandy', 'loamy', 'clay', 'black'].map((s) => <option key={s}>{s}</option>)}</select></F>
          <F l="Irrigation source"><select className="input" value={form.irrigationSource} onChange={set('irrigationSource')}>{['Tube well', 'Canal', 'Open well', 'Rain-fed', 'Drip'].map((s) => <option key={s}>{s}</option>)}</select></F>
          <F l="Current crop"><select className="input" value={form.crop} onChange={set('crop')}>{['wheat', 'mustard', 'gram', 'rice', 'cotton', 'maize', 'soybean', 'tomato', 'potato'].map((c) => <option key={c} value={c}>{cropName(c, lang)}</option>)}</select></F>
          <F l="Soil N"><input className="input" type="number" value={form.N} onChange={set('N')} /></F>
          <F l="Soil P"><input className="input" type="number" value={form.P} onChange={set('P')} /></F>
          <F l="Soil K"><input className="input" type="number" value={form.K} onChange={set('K')} /></F>
          <F l="Soil pH"><input className="input" type="number" step="0.1" value={form.ph} onChange={set('ph')} /></F>
          <button className="btn-leaf justify-center py-3 sm:col-span-2 lg:col-span-4">{t('common.save')}</button>
        </form>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {farms.map((f, i) => (
          <article key={f.id} className="card overflow-hidden">
            <img src={['/images/tea-pickers.jpg', '/images/farmer-sowing.jpg', '/images/tea-hills.jpg'][i % 3]} alt="" className="h-36 w-full object-cover" />
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-display text-2xl font-semibold">{f.name}</h2>
                  <p className="flex items-center gap-1 text-sm text-ink/55"><MapPin className="h-3.5 w-3.5" />{f.district}, {f.state} · {f.areaAcres} acre</p>
                </div>
                <button onClick={() => persist(farms.filter((x) => x.id !== f.id))} className="text-ink/40 hover:text-red-600" aria-label={`Delete ${f.name}`}><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-mist px-3 py-1">{f.soilType} soil</span>
                <span className="rounded-full bg-mist px-3 py-1">{f.irrigationSource}</span>
                {f.crops.map((c) => <span key={c.crop} className="rounded-full bg-lime-100 px-3 py-1 font-semibold">🌱 {cropName(c.crop, lang)} · {c.stage}</span>)}
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
                {[['N', f.soil.N], ['P', f.soil.P], ['K', f.soil.K], ['pH', f.soil.ph]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-mist py-2"><p className="text-xs text-ink/50">{k}</p><p className="font-semibold">{v}</p></div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

function F({ l, children }) {
  return <label className="block"><span className="label">{l}</span>{children}</label>
}
