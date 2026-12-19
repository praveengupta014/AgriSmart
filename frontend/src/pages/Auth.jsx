import { ArrowUpRight, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LanguageSwitcher, Logo } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { LANGUAGES } from '../i18n/translations.js'

// Demo auth screens. In production Amazon Cognito owns sign-up and login (phone + OTP);
// the backend only verifies the Cognito JWT (blueprint §13).

function Shell({ children, title, sub }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-2">
      <div className="relative hidden p-4 lg:block">
        <div className="relative h-full overflow-hidden rounded-[28px]">
          <img src="/images/village-morning.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
          <div className="absolute inset-x-10 bottom-10 text-white">
            <p lang="hi" className="font-display text-4xl leading-tight">“अब फसल की बीमारी फ़ोटो से पता चल जाती है।”</p>
            <p className="mt-3 text-white/70">Built for farmers across Rajasthan, Gujarat, Maharashtra and Punjab.</p>
          </div>
        </div>
      </div>
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between"><Logo /><LanguageSwitcher /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="h-serif text-5xl">{title}</h1>
          <p className="mt-3 text-ink/60">{sub}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

function Submit({ children }) {
  return (
    <button className="btn-leaf w-full justify-between py-2 text-base">
      {children}
      <span className="arrow-box"><ArrowUpRight className="h-4 w-4" /></span>
    </button>
  )
}

export function Login() {
  const { login, t } = useApp()
  const nav = useNavigate()
  const { state } = useLocation()
  const [phone, setPhone] = useState('98290 12345')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')

  // Demo only: no SMS is sent. Real OTP needs Cognito (custom auth) + an SMS sender with
  // Indian DLT registration — see infrastructure/aws/README.md.
  const submit = (e) => {
    e.preventDefault()
    const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
    if (!/^[6-9]\d{9}$/.test(digits)) return setError('Enter a valid 10-digit mobile number. / सही 10 अंकों का मोबाइल नंबर डालें।')
    if (!otpSent) { setError(''); return setOtpSent(true) }
    if (!/^\d{4,6}$/.test(otp)) return setError('Enter the 4–6 digit OTP. / 4–6 अंकों का OTP डालें।')
    login({ phone: digits })
    nav(state?.from ?? '/dashboard')
  }

  return (
    <Shell title={<>{t('common.greeting')} <em>🙏</em></>} sub="Log in with your mobile number.">
      <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="phone">Mobile number</label>
          <div className="relative">
            <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input id="phone" className="input pl-11 text-base" inputMode="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setOtpSent(false); setOtp('') }} required />
          </div>
        </div>
        {otpSent && (
          <div>
            <p className="mb-3 rounded-2xl bg-harvest-100 px-4 py-3 text-sm text-ink/80">
              Demo mode: no SMS is sent. Type any 4 digits (e.g. 1234).<br />
              <span lang="hi">डेमो मोड: SMS नहीं आएगा। कोई भी 4 अंक डालें (जैसे 1234)।</span>
            </p>
            <label className="label" htmlFor="otp">OTP</label>
            <input id="otp" className="input text-center text-xl tracking-[0.6em]" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} required autoFocus />
          </div>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
        <Submit>{otpSent ? t('landing.login') : 'Send OTP'}</Submit>
        <button type="button" onClick={() => { login({ phone }); nav(state?.from ?? '/dashboard') }} className="btn-ghost">
          Continue as demo farmer
        </button>
        <p className="text-center text-sm text-ink/60">New here? <Link to="/register" className="font-semibold text-lime-500">Create account</Link></p>
      </form>
    </Shell>
  )
}

export function Register() {
  const { login, lang, setLang } = useApp()
  const nav = useNavigate()
  const [form, setForm] = useState({ name: '', phone: '', district: 'Chittorgarh', state: 'Rajasthan' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <Shell title={<>Create your <em>account</em></>} sub="Takes 30 seconds. Your language, your district, your farm.">
      <form onSubmit={(e) => { e.preventDefault(); login(form); nav('/farms?new=1') }} className="mt-8 flex flex-col gap-4">
        <div>
          <span className="label">Preferred language</span>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGES.map((l) => (
              <button type="button" key={l.code} onClick={() => setLang(l.code)}
                className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition ${lang === l.code ? 'border-lime-500 bg-lime-100 text-ink' : 'border-cream-200 bg-white text-ink/70'}`}>
                {l.label}
              </button>
            ))}
          </div>
        </div>
        <div><label className="label" htmlFor="name">Full name</label><input id="name" className="input" value={form.name} onChange={set('name')} required /></div>
        <div><label className="label" htmlFor="rphone">Mobile number</label><input id="rphone" className="input" inputMode="tel" value={form.phone} onChange={set('phone')} required /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="district">District</label><input id="district" className="input" value={form.district} onChange={set('district')} /></div>
          <div><label className="label" htmlFor="state">State</label><input id="state" className="input" value={form.state} onChange={set('state')} /></div>
        </div>
        <Submit>Create account</Submit>
        <p className="text-center text-sm text-ink/60">Already registered? <Link to="/login" className="font-semibold text-lime-500">Log in</Link></p>
      </form>
    </Shell>
  )
}
