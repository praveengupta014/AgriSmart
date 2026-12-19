import { TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { cropName, PageHeader, SourceBadge, timeAgo } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { api } from '../services/api.js'
import { MARKET_CROPS } from '../services/mockData.js'

const inr = (n) => `₹${n.toLocaleString('en-IN')}`

export default function Market() {
  const { t, lang } = useApp()
  const [crop, setCrop] = useState('wheat')
  const [d, setD] = useState(null)

  useEffect(() => { setD(null); api.market(crop).then(setD) }, [crop])

  const first = d?.trend[0].modal
  const last = d?.trend.at(-1).modal
  const change = d ? ((last - first) / first) * 100 : 0
  const best = d ? [...d.mandis].sort((a, b) => b.modal - a.modal)[0] : null

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={t('market.title')}
        sub={lang === 'en' ? 'Modal prices at nearby mandis, 30-day trend and MSP. Always check the data date before you travel.' : 'नज़दीकी मंडियों का मॉडल भाव, 30 दिन का रुझान और MSP। जाने से पहले डेटा की तारीख ज़रूर देखें।'}
        right={d && <SourceBadge source={d._source} at={d.fetchedAt} />}
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {Object.keys(MARKET_CROPS).map((c) => (
          <button key={c} onClick={() => setCrop(c)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${crop === c ? 'border-lime-500 bg-lime-100' : 'border-cream-200 bg-white text-ink/70'}`}>
            {cropName(c, lang)}
          </button>
        ))}
      </div>

      {!d ? <p className="text-ink/50">{t('common.loading')}</p> : (
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="card p-6 lg:col-span-2">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-ink/55">{cropName(crop, lang)} · Chittorgarh · {d.unit}</p>
                <p className="font-display text-5xl font-semibold">{inr(last)}</p>
              </div>
              <p className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold ${change >= 0 ? 'bg-lime-100 text-lime-500' : 'bg-red-50 text-red-600'}`}>
                {change >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}{change.toFixed(1)}% · 30 d
              </p>
            </div>
            <div className="mt-6 h-72">
              <ResponsiveContainer>
                <AreaChart data={d.trend} margin={{ left: 0, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8fc552" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#8fc552" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#ece8da" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} interval={5} />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} domain={['dataMin - 100', 'dataMax + 100']} width={56} />
                  <Tooltip formatter={(v) => inr(v)} contentStyle={{ borderRadius: 12, border: '1px solid #ece8da' }} />
                  {d.msp && <ReferenceLine y={d.msp} stroke="#e0a100" strokeDasharray="5 5" label={{ value: `MSP ${inr(d.msp)}`, fontSize: 11, fill: '#6b4f2e', position: 'insideTopLeft' }} />}
                  <Area dataKey="modal" name="Modal price" stroke="#7cb342" strokeWidth={2.5} fill="url(#g)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card flex flex-col p-6">
            <h2 className="font-display text-xl font-semibold">{lang === 'en' ? 'Best nearby price' : 'नज़दीक सबसे अच्छा भाव'}</h2>
            <p className="mt-4 font-display text-4xl font-semibold">{inr(best.modal)}</p>
            <p className="text-ink/60">{best.mandi} · {best.distanceKm} km</p>
            <p className="mt-4 rounded-2xl bg-mist p-4 text-sm text-ink/70">
              {lang === 'en'
                ? `₹${best.modal - d.mandis[0].modal} more per quintal than Chittorgarh. Subtract transport cost (~₹${Math.round(best.distanceKm * 2.5)}/qtl) before deciding.`
                : `चित्तौड़गढ़ से ₹${best.modal - d.mandis[0].modal} प्रति क्विंटल ज़्यादा। फ़ैसले से पहले भाड़ा (~₹${Math.round(best.distanceKm * 2.5)}/क्विंटल) घटाएं।`}
            </p>
            <p className="mt-auto pt-4 text-xs text-ink/45">{d.source}</p>
          </section>

          <section className="card overflow-x-auto p-6 lg:col-span-3">
            <h2 className="font-display text-xl font-semibold">{lang === 'en' ? 'Compare mandis' : 'मंडियों की तुलना'}</h2>
            <table className="mt-4 w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-ink/50">
                <tr><th className="pb-3">Mandi</th><th>km</th><th>Min</th><th>Max</th><th>Modal</th><th>Arrivals</th><th>{t('common.updated')}</th></tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {d.mandis.map((m) => (
                  <tr key={m.mandi} className={m === best ? 'bg-lime-100/60' : ''}>
                    <td className="py-3 font-semibold">{m.mandi}</td>
                    <td>{m.distanceKm}</td>
                    <td>{inr(m.min)}</td>
                    <td>{inr(m.max)}</td>
                    <td className="font-semibold">{inr(m.modal)}</td>
                    <td>{m.arrivalsQtl} qtl</td>
                    <td className={(Date.now() - new Date(m.reportedAt)) > 1.5 * 864e5 ? 'text-harvest-500' : 'text-ink/60'}>{timeAgo(m.reportedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  )
}
