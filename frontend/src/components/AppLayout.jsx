import { CloudSun, Droplets, Home, IndianRupee, Loader2, LogOut, MessageCircle, Mic, Scan, Sprout, Tractor, User } from 'lucide-react'
import { Suspense } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import { LanguageSwitcher, Logo } from './ui.jsx'

const NAV = [
  { to: '/dashboard', key: 'nav.dashboard', icon: Home },
  { to: '/crop-doctor', key: 'nav.cropDoctor', icon: Scan },
  { to: '/assistant', key: 'nav.assistant', icon: MessageCircle },
  { to: '/weather', key: 'nav.weather', icon: CloudSun },
  { to: '/irrigation', key: 'nav.irrigation', icon: Droplets },
  { to: '/market', key: 'nav.market', icon: IndianRupee },
  { to: '/crop-recommendation', key: 'nav.recommend', icon: Sprout },
  { to: '/farms', key: 'nav.farms', icon: Tractor },
  { to: '/profile', key: 'nav.profile', icon: User },
]
const MOBILE = NAV.slice(0, 2).concat(NAV.slice(3, 4), NAV.slice(5, 6))

export default function AppLayout() {
  const { t, user, logout } = useApp()
  const { pathname } = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-ink p-5 text-white lg:flex">
        <Logo light className="mb-8 px-2" />
        <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
          {NAV.map(({ to, key, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-lime-400 text-ink' : 'text-white/70 hover:bg-white/8 hover:text-white'}`
              }
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden />
              {t(key)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 rounded-3xl bg-white/6 p-4">
          <p className="text-xs text-white/60">{user.district}, {user.state}</p>
          <p className="font-semibold">{user.name}</p>
          <button onClick={logout} className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-lime-400 hover:underline">
            <LogOut className="h-3.5 w-3.5" /> {t('nav.logout')}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-cream-200 bg-mist/85 px-4 py-3 backdrop-blur sm:px-8">
          <div className="lg:hidden"><Logo /></div>
          <p className="hidden text-sm text-forest-900/60 lg:block">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <LanguageSwitcher compact />
        </header>

        <main className="flex-1 px-4 pb-28 pt-6 sm:px-8 lg:pb-12">
          <Suspense fallback={<div className="grid h-64 place-items-center text-ink/40"><Loader2 className="h-6 w-6 animate-spin" /></div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Voice assistant FAB — "prominently displayed" (blueprint §10) */}
      {pathname !== '/assistant' && (
        <Link
          to="/assistant?voice=1"
          className="pulse-ring fixed bottom-24 right-5 z-40 grid h-16 w-16 place-items-center rounded-full bg-lime-400 text-ink shadow-xl lg:bottom-8 lg:right-8"
          aria-label={t('common.askVoice')}
          title={t('common.askVoice')}
        >
          <Mic className="h-7 w-7" />
        </Link>
      )}

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-cream-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Mobile">
        {MOBILE.map(({ to, key, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${isActive ? 'text-lime-500' : 'text-ink/55'}`}>
            <Icon className="h-5 w-5" aria-hidden />
            {t(key)}
          </NavLink>
        ))}
        <NavLink to="/profile" className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${isActive ? 'text-lime-500' : 'text-ink/55'}`}>
          <User className="h-5 w-5" aria-hidden />
          {t('nav.profile')}
        </NavLink>
      </nav>
    </div>
  )
}
