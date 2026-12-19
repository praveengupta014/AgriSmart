import {
  ArrowUpRight, BadgeCheck, CloudSun, CornerUpLeft, Droplets, IndianRupee, Leaf, MapPin, Menu, MessageCircle, Mic, Play, Scan, Sprout, X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LanguageSwitcher } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'

const NAV_LINKS = [
  ['#about', 'About'],
  ['#features', 'Features'],
  ['#how', 'How it Works'],
  ['#contact', 'Contact'],
]

function LeafButton({ to, href, children, className = '' }) {
  const inner = (
    <>
      {children}
      <span className="arrow-box"><ArrowUpRight className="h-4 w-4" /></span>
    </>
  )
  return href ? (
    <a href={href} className={`btn-leaf ${className}`}>{inner}</a>
  ) : (
    <Link to={to} className={`btn-leaf ${className}`}>{inner}</Link>
  )
}

function BrandMark({ light }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="AgriSmart AI home">
      <svg viewBox="0 0 48 40" className="h-8 w-9" aria-hidden>
        <path d="M4 34C4 18 14 6 30 4c-1 14-9 26-26 30Z" fill="#8fc552" />
        <path d="M18 36c2-13 11-22 26-24-2 13-11 22-26 24Z" fill="#b4db74" />
      </svg>
      <span className={`text-2xl font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>AgriSmart</span>
    </Link>
  )
}

export default function Landing() {
  const { t, user } = useApp()
  const [open, setOpen] = useState(false)
  const startTo = user ? '/dashboard' : '/register'

  return (
    <div className="bg-white text-ink">
      {/* ═════════════ HERO ═════════════ */}
      <section className="p-2 sm:p-4">
        <div className="relative isolate flex min-h-[min(96dvh,980px)] flex-col overflow-hidden rounded-[22px] sm:rounded-[28px]">
          <img src="/images/tea-hills.jpg" alt="Farmer picking leaves on green terraced hills at sunrise" className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_75%]" />
          {/* misty sky wash so dark type reads, like the reference */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#dfe9df]/95 via-[#e8efe6]/55 to-transparent" />

          {/* Nav */}
          <header className="relative z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-10 sm:pt-7 lg:px-16">
            <BrandMark />
            <nav className="hidden items-center gap-9 md:flex" aria-label="Sections">
              {NAV_LINKS.map(([href, label]) => (
                <a key={href} href={href} className="text-[17px] text-ink/90 transition hover:text-lime-500">{label}</a>
              ))}
            </nav>
            <div className="hidden items-center gap-3 md:flex">
              <LanguageSwitcher />
              <LeafButton to={user ? '/dashboard' : '/login'}>{user ? t('nav.dashboard') : 'Get Started'}</LeafButton>
            </div>
            <button className="glass-light grid h-11 w-11 place-items-center rounded-xl md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </header>
          {open && (
            <div className="glass-light relative z-10 mx-5 mt-3 flex flex-col gap-1 rounded-2xl p-3 md:hidden">
              {NAV_LINKS.map(([href, label]) => (
                <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-medium">{label}</a>
              ))}
              <div className="flex items-center justify-between gap-2 px-1 pt-2">
                <LanguageSwitcher />
                <LeafButton to={user ? '/dashboard' : '/login'}>Get Started</LeafButton>
              </div>
            </div>
          )}

          {/* Headline block */}
          <div className="relative z-10 px-5 pt-14 sm:px-10 sm:pt-20 lg:px-16">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-start">
              <h1 className="font-display text-[3.4rem] font-semibold leading-[0.9] tracking-tight text-ink sm:text-[6.5rem] xl:text-[9.5rem]">
                {t('landing.hero1')}
              </h1>
              <ul className="hidden w-72 flex-col gap-4 pt-4 text-[17px] text-ink/75 lg:flex">
                {['Crop disease detection', 'Weather-smart alerts', 'Smart irrigation advice', 'Mandi price intelligence'].map((x) => (
                  <li key={x} className="flex items-center justify-between">{x}<CornerUpLeft className="h-4 w-4 rotate-90 text-ink/50" /></li>
                ))}
              </ul>
            </div>
            <div className="mt-8 grid gap-8 lg:mt-6 lg:grid-cols-[minmax(0,26rem)_1fr] lg:items-start">
              <div className="order-2 lg:order-1">
                <p className="max-w-sm text-[17px] leading-relaxed text-ink/70">{t('landing.sub')}</p>
                <LeafButton to={startTo} className="mt-8">{t('landing.cta')}</LeafButton>
              </div>
              <p className="order-1 font-display text-[2.6rem] italic leading-none tracking-tight text-ink sm:text-7xl lg:order-2 lg:text-right xl:text-[6.8rem]">
                {t('landing.hero2')}
              </p>
            </div>
          </div>

          {/* Hovering drone — scouting the field, as in the reference hero */}
          <img
            src="/images/drone.png"
            alt=""
            aria-hidden
            className="animate-float pointer-events-none absolute left-1/2 top-[60%] z-[5] w-[70vw] max-w-[520px] -translate-x-1/2 drop-shadow-[0_30px_30px_rgb(13_15_10/0.35)] sm:top-[52%] lg:left-[47%] lg:top-[47%] lg:w-[32vw]"
          />

          {/* Floating chips */}
          <div className="relative z-10 mt-auto flex items-end justify-between gap-4 px-5 pb-6 pt-16 sm:px-10 lg:px-16" aria-hidden>
            <div className="glass-light hidden rounded-2xl p-1.5 shadow-lg sm:block">
              <img src="/images/farmer-sowing.jpg" alt="" className="h-28 w-40 rounded-xl object-cover object-[60%_40%]" />
            </div>
            <div className="relative ml-auto flex items-end">
              <div className="glass-light mb-16 mr-[-18px] flex items-center gap-3 rounded-full py-2 pl-2 pr-6 shadow-lg">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white"><Scan className="h-4 w-4" /></span>
                <span className="text-[15px]">Early Blight: 87%</span>
              </div>
              <div className="glass-light rounded-full p-2.5 shadow-xl">
                <img src="/images/tea-pickers.jpg" alt="" className="h-32 w-32 rounded-full object-cover object-[45%_65%] sm:h-40 sm:w-40" />
              </div>
              <div className="glass-light -ml-6 mb-2 flex items-center gap-3 rounded-full py-2 pl-2 pr-6 shadow-lg">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-lime-400 text-ink"><Droplets className="h-4 w-4" /></span>
                <span className="text-[15px]">Moisture: 24%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════ WHO WE ARE ═════════════ */}
      <section id="about" className="mx-auto max-w-[1360px] scroll-mt-4 px-5 py-24 sm:px-10 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            <span className="tag">Who we are</span>
            <h2 className="h-serif mt-6 text-4xl leading-[1.1] sm:text-6xl">
              Turning everyday farming decisions into <em>AI-guided action</em>
            </h2>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink/65">
              AgriSmart AI combines a leaf-photo Crop Doctor, ML crop and irrigation advice, live weather and mandi prices, and a voice assistant that speaks your language — all grounded in verified ICAR guidance.
            </p>
            <LeafButton href="#features" className="mt-10">Explore features</LeafButton>
          </div>
          <div className="grid grid-cols-[1fr_1.35fr] gap-5">
            <div className="flex flex-col gap-5">
              <div className="flex flex-1 flex-col justify-between rounded-3xl bg-mist p-6">
                <VoiceBars />
                <p className="mt-6 text-[15px] leading-snug text-ink/80">Ask by voice in Hindi, English, Gujarati, Marathi, Punjabi & Rajasthani</p>
              </div>
              <div className="relative overflow-hidden rounded-3xl bg-lime-200 p-6">
                <Leaf className="absolute -right-3 -top-3 h-16 w-16 text-lime-300" aria-hidden />
                <p className="font-display text-6xl font-semibold">38</p>
                <p className="mt-3 text-[15px] leading-snug text-ink/75">leaf-disease classes recognised by our EfficientNet-B0 model.</p>
              </div>
            </div>
            <img src="/images/rice-transplant.jpg" alt="Farmer carrying rice seedlings through a flooded paddy at sunset" className="h-full min-h-[420px] w-full rounded-3xl object-cover" loading="lazy" />
          </div>
        </div>
      </section>

      {/* ═════════════ FEATURES ═════════════ */}
      <section id="features" className="scroll-mt-4 bg-mist">
        <div className="mx-auto max-w-[1360px] px-5 py-24 sm:px-10 lg:py-32">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <span className="tag">Features overview</span>
              <h2 className="h-serif mt-6 max-w-3xl text-4xl leading-[1.1] sm:text-6xl">Smart farming tools <em>that work for you</em></h2>
            </div>
            <p className="max-w-md text-[17px] leading-relaxed text-ink/65">
              Six modules that share one farmer profile, so a weather alert, a disease scan and a mandi price all know which farm and crop you mean.
            </p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [Scan, 'AI Crop Doctor', 'Photo of a leaf → likely disease, confidence score and verified next steps. Flags blurry photos instead of guessing.', '/crop-doctor', true],
              [Sprout, 'Smart Crop Advisor', 'Soil NPK, pH, rainfall and temperature in — crops ranked by suitability, with the reasons shown.', '/crop-recommendation'],
              [CloudSun, 'Weather Intelligence', 'A 7-day forecast for your farm, turned into actions: spray, irrigate or harvest.', '/weather'],
              [Droplets, 'Smart Irrigation', 'Soil moisture + forecast rain + growth stage tells you when and how much to water. Advisory only.', '/irrigation'],
              [IndianRupee, 'Mandi Intelligence', 'Modal prices in nearby mandis, 30-day trends, MSP and data-freshness labels.', '/market'],
              [MessageCircle, 'Multilingual Voice AI', 'Ask by voice; answers come from Amazon Bedrock with RAG over verified agricultural sources.', '/assistant'],
            ].map(([Icon, title, text, to, featured]) => (
              <article key={title} className="group flex flex-col rounded-3xl bg-white p-8 transition hover:-translate-y-1 hover:shadow-[0_20px_50px_-25px_rgb(13_15_10/.25)]">
                <span className={`grid h-14 w-14 place-items-center rounded-full ${featured ? 'bg-lime-400 text-ink' : 'bg-mist text-ink/80'} group-hover:bg-lime-400`}>
                  <Icon className="h-6 w-6" strokeWidth={1.6} />
                </span>
                <h3 className="mt-10 font-display text-2xl font-semibold">{title}</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-ink/65">{text}</p>
                <Link to={to} className={`mt-8 inline-flex w-fit items-center gap-1.5 border-b pb-1 text-[16px] ${featured ? 'border-lime-500 text-lime-500' : 'border-ink'}`}>
                  Learn More <ArrowUpRight className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        </div>
        {/* dark band — the reference shows partner logos; we show the real AWS stack */}
        <div className="bg-ink">
          <div className="mx-auto grid max-w-[1360px] grid-cols-2 items-center gap-x-6 gap-y-8 px-5 py-14 sm:grid-cols-4 sm:px-10 xl:grid-cols-8">
            {['Amazon Bedrock', 'SageMaker', 'Amazon S3', 'Cognito', 'API Gateway', 'AWS Lambda', 'IoT Core', 'CloudWatch'].map((s) => (
              <span key={s} className="flex flex-col items-center text-center">
                <span className="whitespace-nowrap text-base font-semibold tracking-wide text-white">{s.toUpperCase()}</span>
                <span className="text-[10px] tracking-[0.3em] text-white/50">POWERED BY AWS</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ═════════════ HOW IT WORKS ═════════════ */}
      <section id="how" className="mx-auto max-w-[1360px] scroll-mt-4 px-5 py-24 sm:px-10 lg:py-32">
        <div className="text-center">
          <span className="tag">How it works</span>
          <h2 className="h-serif mx-auto mt-6 max-w-3xl text-4xl leading-[1.1] sm:text-6xl">
            From your field to <em>a clear answer</em>
          </h2>
        </div>
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['01', 'Snap or speak', 'Photograph a leaf or press the mic and ask in your own language.', '/images/farmer-sowing.jpg', '50% 45%'],
            ['02', 'We check the input', 'Image quality, crop and farm location are validated before any prediction.', '/images/tea-pickers.jpg', '40% 70%'],
            ['03', 'AI analyses everything', 'SageMaker models and Bedrock RAG combine your data with verified ICAR guidance.', '/images/tea-hills.jpg', '45% 80%'],
            ['04', 'Act with confidence', 'Clear next steps, read aloud — with reasons, confidence and sources.', '/images/cattle-sunrise.jpg', '50% 55%'],
          ].map(([n, title, text, img, pos], i) => {
            const numberTop = i % 2 === 0
            return (
              <article key={n} className="flex min-h-[560px] flex-col rounded-3xl bg-mist p-7">
                {numberTop ? (
                  <>
                    <p className="font-display text-6xl italic text-ink/55">{n}</p>
                    <img src={img} alt="" className="mt-auto h-52 w-full rounded-2xl object-cover" style={{ objectPosition: pos }} loading="lazy" />
                    <h3 className="mt-8 font-display text-2xl font-semibold">{title}</h3>
                    <p className="mt-3 text-[16px] leading-relaxed text-ink/65">{text}</p>
                  </>
                ) : (
                  <>
                    <img src={img} alt="" className="h-52 w-full rounded-2xl object-cover" style={{ objectPosition: pos }} loading="lazy" />
                    <h3 className="mt-8 font-display text-2xl font-semibold">{title}</h3>
                    <p className="mt-3 text-[16px] leading-relaxed text-ink/65">{text}</p>
                    <p className="mt-auto pt-8 font-display text-6xl italic text-ink/55">{n}</p>
                  </>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {/* ═════════════ REGIONAL BANNER ═════════════ */}
      <section className="relative isolate overflow-hidden">
        <img src="/images/tea-pickers.jpg" alt="Workers harvesting a wide green field below a forest" className="absolute inset-0 -z-10 h-full w-full object-cover" loading="lazy" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
        <div className="mx-auto flex min-h-[620px] max-w-[1360px] flex-col justify-between px-5 py-10 sm:px-10 lg:min-h-[720px]">
          <div className="ml-auto max-w-xs rounded-3xl bg-mist p-7 shadow-xl">
            <DotMatrix />
            <p className="mt-6 text-[16px] leading-snug text-ink/80">
              Advice tuned to <b className="font-semibold">your district</b> — local weather, soil, season and nearby mandis.
            </p>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Link to={startTo} className="flex items-center gap-4 text-lg text-white">
              <span className="grid h-16 w-16 place-items-center rounded-full border border-white/70 bg-white/10 backdrop-blur"><Play className="h-6 w-6 fill-white" /></span>
              Try the live demo
            </Link>
            <p className="glass flex items-center gap-2 rounded-full px-5 py-3 text-white">
              <MapPin className="h-4 w-4 text-lime-300" /> Chittorgarh, Rajasthan → Nimbahera · Neemuch mandis
            </p>
          </div>
        </div>
      </section>

      {/* ═════════════ NUMBERS ═════════════ */}
      <section className="mx-auto max-w-[1360px] px-5 py-24 sm:px-10 lg:py-32">
        <div className="text-center">
          <span className="tag border-ink/60">The numbers</span>
          <h2 className="h-serif mt-6 text-4xl sm:text-6xl">Built for Bharat, <em>by the numbers</em></h2>
        </div>
        <div className="mt-16 grid grid-cols-2 gap-y-12 lg:grid-cols-4">
          {[
            ['6', 'Indian languages'],
            ['38', 'Disease classes'],
            ['22', 'Crops in the advisor'],
            ['7-day', 'Farm-level forecast'],
          ].map(([n, l], i) => (
            <div key={l} className={`px-4 sm:px-10 ${i % 4 !== 0 ? 'lg:border-l lg:border-dashed lg:border-ink/25' : ''} ${i % 2 === 1 ? 'border-l border-dashed border-ink/25 lg:border-l' : ''}`}>
              <p className="font-display text-6xl font-semibold sm:text-7xl">{n}</p>
              <p className="mt-5 text-lg text-ink/70">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═════════════ VOICE SHOWCASE (stacked cards) ═════════════ */}
      <section className="mx-auto max-w-[1360px] px-5 pb-24 sm:px-10 lg:pb-32">
        <div className="grid gap-16 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div className="relative mx-auto h-[460px] w-full max-w-md sm:h-[540px]">
            <img src="/images/cattle-sunrise.jpg" alt="" className="absolute inset-0 h-full w-full -rotate-6 rounded-3xl object-cover shadow-lg" loading="lazy" />
            <img src="/images/rice-transplant.jpg" alt="" className="absolute inset-0 h-full w-full -rotate-3 rounded-3xl object-cover shadow-lg" loading="lazy" />
            <img src="/images/village-morning.jpg" alt="A woman carrying a pot across a misty field at sunrise, cattle grazing nearby" className="absolute inset-0 h-full w-full rounded-3xl border-4 border-white object-cover shadow-xl" loading="lazy" />
          </div>
          <div>
            <span className="tag">Voice assistant</span>
            <h2 className="h-serif mt-6 text-4xl leading-[1.1] sm:text-6xl">Ask it like you’d ask <em>a fellow farmer</em></h2>
            <svg viewBox="0 0 60 44" className="mt-10 h-12 w-16 fill-lime-400" aria-hidden><path d="M0 0h26v24c0 10-6 18-16 20l-3-6c6-2 8-6 8-12H0zM34 0h26v24c0 10-6 18-16 20l-3-6c6-2 8-6 8-12H34z" /></svg>
            <p lang="hi" className="mt-8 text-2xl leading-relaxed">“मेरी टमाटर की फसल के पत्ते पीले हो रहे हैं, क्या करूं?”</p>
            <p className="mt-4 text-[17px] leading-relaxed text-ink/65">
              AgriSmart answers in Hindi: it lists the likely causes (nutrients, water, disease), suggests three safe checks, and asks for a leaf photo so the Crop Doctor can help — without jumping to a diagnosis.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-lime-100 px-4 py-2 text-sm"><BadgeCheck className="h-4 w-4 text-lime-500" /> Grounded in ICAR guidance</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-mist px-4 py-2 text-sm"><Mic className="h-4 w-4" /> Speaks the answer back</span>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════════ CTA + FOOTER ═════════════ */}
      <footer id="contact" className="scroll-mt-4 bg-ink">
        <div className="relative isolate overflow-hidden rounded-b-[28px]">
          <img src="/images/tea-hills.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_60%]" loading="lazy" />
          <div className="absolute inset-0 -z-10 bg-ink/55" />
          <div className="mx-auto flex min-h-[520px] max-w-3xl flex-col items-center justify-center px-5 py-24 text-center">
            <h2 className="font-display text-4xl font-semibold leading-[1.1] text-white sm:text-6xl">
              Start farming smarter <em className="font-normal italic">this season</em>
            </h2>
            <LeafButton to={startTo} className="mt-10">{t('landing.cta')}</LeafButton>
          </div>
        </div>

        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 pb-10 pt-20 text-white/70 sm:px-10 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
          <div>
            <BrandMark light />
            <p className="mt-6 max-w-sm leading-relaxed">AI crop diagnosis, weather and mandi intelligence, and a voice assistant in Indian languages — built on AWS.</p>
          </div>
          <FooterCol title="Product" links={[['Crop Doctor', '/crop-doctor'], ['AI Assistant', '/assistant'], ['Weather', '/weather'], ['Mandi Prices', '/market'], ['Crop Advisor', '/crop-recommendation']]} />
          <FooterCol title="Account" links={[['Log in', '/login'], ['Create account', '/register'], ['My Farms', '/farms'], ['Dashboard', '/dashboard']]} />
          <div>
            <p className="font-display text-2xl text-white">Help</p>
            <ul className="mt-6 space-y-4">
              <li>Kisan Call Centre: <a href="tel:18001801551" className="text-white hover:text-lime-300">1800-180-1551</a></li>
              <li>Confirm treatments with your local Krishi Vigyan Kendra.</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-5 pb-10 text-sm text-white/55 sm:flex-row sm:justify-between sm:px-10">
          <p>© 2026 AgriSmart AI · Amazon Hackathon</p>
          <p>Advisory information only — predictions are model estimates.</p>
        </div>
      </footer>
    </div>
  )
}

function FooterCol({ title, links }) {
  return (
    <div>
      <p className="font-display text-2xl text-white">{title}</p>
      <ul className="mt-6 space-y-4">
        {links.map(([l, to]) => (
          <li key={l}><Link to={to} className="hover:text-white">{l}</Link></li>
        ))}
      </ul>
    </div>
  )
}

function VoiceBars() {
  const bars = [44, 70, 100, 30, 52, 20, 40, 62, 28, 85, 38, 60, 24]
  return (
    <div className="flex h-36 items-center gap-2.5" aria-hidden>
      {bars.map((h, i) => (
        <span key={i} className={`w-1.5 rounded-full ${i % 3 === 1 ? 'bg-ink/10' : 'bg-lime-400'}`} style={{ height: `${h}%` }} />
      ))}
    </div>
  )
}

function DotMatrix() {
  const cols = [8, 5, 2]
  return (
    <div className="flex gap-5" aria-hidden>
      {cols.map((filled, c) => (
        <div key={c} className="grid grid-cols-2 gap-1.5">
          {Array.from({ length: 16 }, (_, i) => {
            const row = Math.floor(i / 2)
            return <span key={i} className={`h-4 w-4 rounded-full ${row >= 8 - filled ? 'bg-lime-400' : 'bg-ink/8'}`} />
          })}
        </div>
      ))}
    </div>
  )
}
