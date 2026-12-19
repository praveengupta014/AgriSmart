import { LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { LANGUAGES } from '../i18n/translations.js'

export default function Profile() {
  const { t, user, setUser, lang, setLang, logout } = useApp()
  const nav = useNavigate()
  const set = (k) => (e) => setUser({ ...user, [k]: e.target.value })

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('profile.title')} />
      <div className="card space-y-5 p-6">
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-lime-400 font-display text-2xl font-semibold">{user?.name?.[0] ?? 'K'}</span>
          <div><p className="text-xl font-semibold">{user?.name}</p><p className="text-sm text-ink/55">{user?.phone}</p></div>
        </div>
        <label className="block"><span className="label">Name</span><input className="input" value={user?.name ?? ''} onChange={set('name')} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">District</span><input className="input" value={user?.district ?? ''} onChange={set('district')} /></label>
          <label className="block"><span className="label">State</span><input className="input" value={user?.state ?? ''} onChange={set('state')} /></label>
        </div>
        <div>
          <span className="label">Language</span>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGES.map((l) => (
              <button key={l.code} onClick={() => setLang(l.code)} className={`rounded-2xl border px-3 py-3 text-sm font-semibold ${lang === l.code ? 'border-lime-500 bg-lime-100' : 'border-cream-200 bg-white text-ink/70'}`}>{l.label}</button>
            ))}
          </div>
          {lang === 'raj' && <p className="mt-2 text-xs text-ink/55">राजस्थानी: text-only for now; voice uses Hindi (blueprint §09).</p>}
        </div>
        <button onClick={() => { logout(); nav('/') }} className="btn-ghost"><LogOut className="h-4 w-4" />{t('nav.logout')}</button>
      </div>
    </div>
  )
}
