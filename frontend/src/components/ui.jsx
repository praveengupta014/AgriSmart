import { Languages } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import { LANGUAGES } from '../i18n/translations.js'

export function Logo({ light = false, className = '' }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`} aria-label="AgriSmart AI home">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${light ? 'bg-lime-300' : 'bg-forest-900'}`}>
        <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden>
          <path d="M18 46c0-15 11-26 28-26-1 16-11 27-26 27" fill={light ? '#14301f' : '#c8e67a'} />
          <path d="M18 48c4-9 11-15 19-19" stroke={light ? '#c8e67a' : '#14301f'} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-forest-900'}`}>
        AgriSmart<span className={light ? 'text-lime-300' : 'text-leaf-600'}> AI</span>
      </span>
    </Link>
  )
}

export function LanguageSwitcher({ dark = false, compact = false }) {
  const { lang, setLang } = useApp()
  return (
    <label className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold ${dark ? 'glass text-white' : 'border border-cream-200 bg-white text-forest-900'}`}>
      <Languages className="h-4 w-4" aria-hidden />
      <span className="sr-only">Language</span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className={`cursor-pointer appearance-none bg-transparent pr-1 outline-none ${compact ? 'w-16' : ''}`}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} className="text-forest-900">
            {l.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function SourceBadge({ source, provider, at }) {
  const { t } = useApp()
  const live = source === 'api' || (provider && provider !== 'Demo')
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${live ? 'bg-leaf-100 text-leaf-700' : 'bg-harvest-100 text-soil-600'}`}
      title={at ? new Date(at).toLocaleString('en-IN') : undefined}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-leaf-500' : 'bg-harvest-500'}`} />
      {live ? `${t('common.live')}${provider ? ` · ${provider}` : ''}` : t('common.demo')}
      {at && <span className="font-normal opacity-70">· {timeAgo(at)}</span>}
    </span>
  )
}

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86400)} d ago`
}

export function PageHeader({ title, sub, right }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="h-serif text-3xl sm:text-5xl">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-sm text-ink/60">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function Meter({ value, tone = 'leaf' }) {
  const color = tone === 'harvest' ? 'bg-harvest-500' : tone === 'red' ? 'bg-red-500' : 'bg-leaf-600'
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-cream-200" role="meter" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}

export const CROP_NAMES = {
  wheat: ['Wheat', 'गेहूं'], mustard: ['Mustard', 'सरसों'], gram: ['Gram', 'चना'], tomato: ['Tomato', 'टमाटर'],
  potato: ['Potato', 'आलू'], cotton: ['Cotton', 'कपास'], rice: ['Rice', 'धान'], maize: ['Maize', 'मक्का'],
  soybean: ['Soybean', 'सोयाबीन'], garlic: ['Garlic', 'लहसुन'], onion: ['Onion', 'प्याज़'], vegetables: ['Vegetables', 'सब्ज़ियां'],
}
export const cropName = (c, lang) => (CROP_NAMES[c] ? (lang === 'en' ? CROP_NAMES[c][0] : CROP_NAMES[c][1]) : c)
