import { AlertTriangle, BadgeCheck, Camera, CheckCircle2, Eye, ImagePlus, Loader2, RotateCcw, ShieldAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cropName, Meter, PageHeader, SourceBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { checkImageQuality } from '../hooks/useImageQuality.js'
import { api } from '../services/api.js'
import { DOCTOR_CROPS } from '../services/mockData.js'

// Why the ML service would not name a disease (ml-service/inference/disease.py → uncertainReason).
const UNCERTAIN_MSG = {
  not_a_leaf: {
    en: 'This does not look like a close-up of a crop leaf. Photograph one affected leaf so it fills most of the frame, then try again.',
    hi: 'यह फ़सल के पत्ते की पास से ली गई फ़ोटो नहीं लगती। एक प्रभावित पत्ते की फ़ोटो इस तरह लें कि वह फ़्रेम का ज़्यादातर हिस्सा भर दे, फिर दोबारा कोशिश करें।',
  },
  crop_not_supported: {
    en: 'Photo check is not available for this crop yet (it works for tomato and potato). For help, contact your nearest KVK or call 1800-180-1551.',
    hi: 'इस फ़सल के लिए फ़ोटो जांच अभी उपलब्ध नहीं है (टमाटर और आलू के लिए काम करती है)। मदद के लिए नज़दीकी KVK से संपर्क करें या 1800-180-1551 पर कॉल करें।',
  },
  crop_mismatch: {
    en: 'This leaf does not look like the crop you selected. Check the crop choice above and try again.',
    hi: 'यह पत्ता चुनी गई फ़सल का नहीं लगता। ऊपर फ़सल का चुनाव जांचें और दोबारा कोशिश करें।',
  },
}
// For these reasons the model's ranked guesses are meaningless, so they are not shown.
const NO_ALTERNATIVES = new Set(['not_a_leaf', 'crop_not_supported', 'crop_mismatch'])

// Grad-CAM from ml-service/inference/explain.py: where on the leaf the model based its answer.
function ExplainPanel({ ex, lang }) {
  const [show, setShow] = useState('heatmap')
  const en = lang === 'en'
  const pct = (v) => `${Math.round(v * 100)}%`
  const offLeaf = ex.focusOnLeaf < 0.6
  return (
    <div className="mt-6 rounded-2xl border border-cream-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold"><Eye className="h-4 w-4 text-lime-500" />{en ? 'Why the AI decided this' : 'AI ने यह फ़ैसला क्यों लिया'}</p>
        <div className="flex rounded-full bg-mist p-1 text-xs font-semibold" role="radiogroup" aria-label={en ? 'Image view' : 'फ़ोटो दृश्य'}>
          {[['heatmap', en ? 'Heatmap' : 'हीटमैप'], ['original', en ? 'Original' : 'असली फ़ोटो']].map(([k, label]) => (
            <button key={k} role="radio" aria-checked={show === k} onClick={() => setShow(k)}
              className={`rounded-full px-3 py-1.5 ${show === k ? 'bg-white shadow-sm' : 'text-ink/60'}`}>{label}</button>
          ))}
        </div>
      </div>
      <img src={show === 'heatmap' ? ex.heatmap : ex.original}
        alt={en ? 'Leaf with the areas the model relied on shown in red' : 'पत्ता, जिसमें मॉडल ने जिन हिस्सों को देखा वे लाल रंग में हैं'}
        className="mt-3 aspect-square w-full rounded-xl object-cover" />
      <div className="mt-3 flex items-center gap-2 text-xs text-ink/60">
        <span>{en ? 'Ignored' : 'अनदेखा'}</span>
        <span className="h-2 flex-1 rounded-full" style={{ background: 'linear-gradient(90deg,#00008f,#0000ff,#00ffff,#ffff00,#ff0000,#800000)' }} />
        <span>{en ? 'Decided by' : 'फ़ैसले का आधार'}</span>
      </div>
      <p className="mt-3 text-sm text-ink/75">
        {en
          ? 'Red areas are the parts of the leaf the model relied on most. If they sit on the spots or damaged tissue, the answer is based on the right evidence.'
          : 'लाल हिस्से वे हैं जिन पर मॉडल ने सबसे ज़्यादा ध्यान दिया। अगर वे धब्बों या ख़राब हिस्से पर हैं, तो जवाब सही आधार पर है।'}
      </p>
      <p className="mt-2 text-xs text-ink/50">
        {en ? 'Focus area' : 'ध्यान का क्षेत्र'} {pct(ex.focusArea)} · {en ? 'on the leaf' : 'पत्ते पर'} {pct(ex.focusOnLeaf)} · Grad-CAM
      </p>
      {offLeaf && (
        <p className="mt-2 flex items-start gap-2 rounded-xl bg-harvest-100 p-3 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-harvest-500" />
          {en
            ? 'The model also looked at the background, not only the leaf. Retake the photo with the leaf filling the frame.'
            : 'मॉडल ने पत्ते के साथ पीछे की चीज़ों को भी देखा। पत्ते को पूरे फ़्रेम में रखकर दोबारा फ़ोटो लें।'}
        </p>
      )}
    </div>
  )
}

export default function CropDoctor() {
  const { t, lang } = useApp()
  const L = (o) => (o ? (lang === 'en' ? o.en : o.hi ?? o.en) : null)
  const [crop, setCrop] = useState('tomato')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [quality, setQuality] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState([])
  const inputRef = useRef(null)

  useEffect(() => { api.scanHistory().then((r) => setHistory(r.scans)) }, [])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const onFile = async (f) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
    setQuality(await checkImageQuality(f))
  }

  const analyze = async () => {
    setBusy(true)
    const r = await api.analyzeLeaf(file, crop, quality)
    setResult(r)
    setHistory((h) => [r, ...h])
    setBusy(false)
  }

  const reset = () => { setFile(null); setPreview(null); setQuality(null); setResult(null) }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={t('doctor.title')} sub={t('doctor.sub')} />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        {/* Upload */}
        <section className="card p-5">
          <label className="label" htmlFor="crop">{t('doctor.crop')}</label>
          <div className="mb-4 flex flex-wrap gap-2" id="crop" role="radiogroup">
            {DOCTOR_CROPS.map((c) => (
              <button key={c} role="radio" aria-checked={crop === c} onClick={() => setCrop(c)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold ${crop === c ? 'border-lime-500 bg-lime-100' : 'border-cream-200 bg-white text-ink/70'}`}>
                {cropName(c, lang)}
              </button>
            ))}
          </div>

          {!preview ? (
            <button
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]) }}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-lime-400 bg-lime-100/50 text-center transition hover:bg-lime-100"
            >
              <span className="grid h-16 w-16 place-items-center rounded-full bg-lime-400"><Camera className="h-7 w-7" /></span>
              <span className="text-lg font-semibold">{t('doctor.upload')}</span>
              <span className="max-w-xs text-sm text-ink/55">{lang === 'en' ? 'One leaf, daylight, fill the frame. JPG/PNG.' : 'एक पत्ता, दिन की रोशनी, पत्ता पूरे फ़्रेम में। JPG/PNG.'}</span>
            </button>
          ) : (
            <div className="relative overflow-hidden rounded-3xl">
              <img src={preview} alt="Uploaded leaf" className="aspect-[4/3] w-full object-cover" />
              {busy && (
                <div className="absolute inset-0 grid place-items-center bg-ink/40">
                  <div className="absolute inset-8 rounded-2xl border-2 border-dashed border-lime-300" />
                  <span className="flex items-center gap-2 rounded-full bg-lime-400 px-4 py-2 text-sm font-semibold"><Loader2 className="h-4 w-4 animate-spin" /> Analyzing…</span>
                </div>
              )}
              <button onClick={reset} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90" aria-label="Remove photo"><RotateCcw className="h-4 w-4" /></button>
            </div>
          )}
          <input ref={inputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files[0])} />

          {quality && (
            <div className={`mt-4 rounded-2xl p-4 text-sm ${quality.ok ? 'bg-lime-100' : 'bg-harvest-100'}`}>
              <p className="flex items-center gap-2 font-semibold">
                {quality.ok ? <BadgeCheck className="h-4 w-4 text-lime-500" /> : <AlertTriangle className="h-4 w-4 text-harvest-500" />}
                {lang === 'en' ? 'Image quality check' : 'फ़ोटो गुणवत्ता जांच'}: {quality.ok ? (lang === 'en' ? 'Good' : 'अच्छी') : (lang === 'en' ? 'Needs attention' : 'सुधार चाहिए')}
              </p>
              {quality.issues.length > 0 && <ul className="mt-1.5 list-disc pl-6 text-ink/70">{quality.issues.map((i) => <li key={i.en}>{L(i)}</li>)}</ul>}
              <p className="mt-1.5 text-xs text-ink/50">brightness {quality.brightness} · sharpness {quality.sharpness} · leaf {Math.round(quality.leafRatio * 100)}%</p>
            </div>
          )}

          <button onClick={analyze} disabled={!file || busy} className="btn-leaf mt-4 w-full justify-center py-3 text-base">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {t('common.analyze')}
          </button>
        </section>

        {/* Result */}
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">{t('doctor.result')}</h2>
            {result && <SourceBadge source={result._source} />}
          </div>
          {!result ? (
            <div className="mt-10 flex flex-col items-center gap-3 text-center text-ink/50">
              <img src="/images/tea-pickers.jpg" alt="" className="h-40 w-full rounded-2xl object-cover opacity-80" />
              <p>{lang === 'en' ? 'Your diagnosis will appear here.' : 'जांच का परिणाम यहां दिखेगा।'}</p>
            </div>
          ) : result.uncertain ? (
            <div className="mt-5 rounded-2xl bg-harvest-100 p-5">
              <p className="flex items-center gap-2 text-lg font-semibold"><ShieldAlert className="h-5 w-5 text-harvest-500" />{lang === 'en' ? 'Uncertain' : 'अनिश्चित'} · {Math.round(result.confidence * 100)}%</p>
              <p className="mt-2 text-ink/75">{UNCERTAIN_MSG[result.uncertainReason]?.[lang === 'en' ? 'en' : 'hi'] ?? t('doctor.uncertain')}</p>
              {result.alternatives?.length > 0 && !NO_ALTERNATIVES.has(result.uncertainReason) && (
                <p className="mt-3 text-sm text-ink/60">{lang === 'en' ? 'Possible' : 'संभावित'}: {result.alternatives.map((a) => (lang === 'en' ? a.name : a.hi)).join(', ')}</p>
              )}
            </div>
          ) : result.healthy ? (
            <div className="mt-5 rounded-2xl bg-lime-100 p-5">
              <p className="flex items-center gap-2 text-lg font-semibold"><CheckCircle2 className="h-5 w-5 text-lime-500" />{lang === 'en' ? 'Looks healthy' : 'पत्ता स्वस्थ दिख रहा है'} · {Math.round(result.confidence * 100)}%</p>
              <p className="mt-2 text-ink/75">{lang === 'en' ? 'No disease signs found in this photo. Keep checking a few plants across the field every week.' : 'इस फ़ोटो में रोग के लक्षण नहीं मिले। हर हफ़्ते खेत में अलग-अलग जगह के कुछ पौधे जांचते रहें।'}</p>
            </div>
          ) : (
            <div className="mt-5">
              <p className="text-sm text-ink/55">{cropName(result.crop, lang)}{result.pathogen && <> · <i>{result.pathogen}</i></>}</p>
              <p className="font-display text-4xl font-semibold">{lang === 'en' ? result.disease : result.diseaseHi ?? result.disease}</p>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-sm"><span>{t('doctor.confidence')}</span><b>{Math.round(result.confidence * 100)}%</b></div>
                <Meter value={result.confidence} />
              </div>
              {result.symptoms && (
                <div className="mt-5 rounded-2xl bg-mist p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">{lang === 'en' ? 'Symptoms' : 'लक्षण'}</p>
                  <p className="mt-1">{L(result.symptoms)}</p>
                </div>
              )}
              <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-ink/50">{t('doctor.next')}</p>
              <ol className="mt-2 space-y-2">
                {(L(result.steps) ?? []).map((s, i) => (
                  <li key={i} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime-400 text-xs font-bold">{i + 1}</span>{s}</li>
                ))}
              </ol>
              <p className="mt-5 flex items-center gap-1.5 text-xs text-ink/55"><BadgeCheck className="h-4 w-4 text-lime-500" />{result.source}</p>
            </div>
          )}
          {result?.explanation && <ExplainPanel key={result.id} ex={result.explanation} lang={lang} />}
        </section>
      </div>

      {/* History */}
      <section className="card mt-5 p-6">
        <h2 className="font-display text-xl font-semibold">{t('doctor.history')}</h2>
        <ul className="mt-3 divide-y divide-cream-200">
          {history.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-3 text-sm">
              <span><b>{cropName(s.crop, lang)}</b> · {s.disease ? (lang === 'en' ? s.disease : s.diseaseHi ?? s.disease) : s.healthy ? (lang === 'en' ? 'Healthy' : 'स्वस्थ') : (lang === 'en' ? 'Uncertain' : 'अनिश्चित')}</span>
              <span className="text-ink/55">{Math.round(s.confidence * 100)}% · {new Date(s.createdAt).toLocaleDateString('en-IN')}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
