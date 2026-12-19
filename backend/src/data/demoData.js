// Demo data used when the backend is not running. Replace with real sources:
// market → Agmarknet / data.gov.in mandi price API; diagnosis → ml-service EfficientNet-B0.

export const DEMO_FARMS = [
  { id: 'f1', name: 'Nimbahera Road Khet', district: 'Chittorgarh', state: 'Rajasthan', lat: 24.88, lon: 74.62, areaAcres: 4.5, soilType: 'black', irrigationSource: 'Tube well',
    crops: [{ crop: 'wheat', stage: 'vegetative', sownOn: '2026-11-12' }, { crop: 'mustard', stage: 'flowering', sownOn: '2026-10-20' }],
    soil: { N: 62, P: 38, K: 210, ph: 7.6, moisture: 24, testedOn: '2026-10-02', source: 'lab' } },
  { id: 'f2', name: 'Nadi Kinare Wala Khet', district: 'Chittorgarh', state: 'Rajasthan', lat: 24.9, lon: 74.66, areaAcres: 2, soilType: 'loamy', irrigationSource: 'Canal',
    crops: [{ crop: 'gram', stage: 'vegetative', sownOn: '2026-11-01' }],
    soil: { N: 40, P: 52, K: 180, ph: 7.2, moisture: 19, testedOn: '2026-09-18', source: 'manual' } },
]

const DISEASES = {
  tomato: [
    { name: 'Early Blight', hi: 'अगेती झुलसा', pathogen: 'Alternaria solani',
      symptoms: { en: 'Brown spots with concentric rings on older leaves, yellowing around spots.', hi: 'पुराने पत्तों पर गोल छल्लों वाले भूरे धब्बे, धब्बों के आसपास पीलापन।' },
      steps: { en: ['Remove and destroy infected lower leaves.', 'Avoid overhead watering; water at the base in the morning.', 'Spray a recommended fungicide (e.g. mancozeb or chlorothalonil) as per label dose — confirm with your KVK.', 'Rotate crops; do not plant tomato/potato in the same plot next season.'],
               hi: ['संक्रमित निचले पत्ते तोड़कर नष्ट करें।', 'ऊपर से पानी न डालें; सुबह जड़ों में पानी दें।', 'लेबल पर दी मात्रा में अनुशंसित फफूंदनाशक (जैसे मैंकोज़ेब) का छिड़काव करें — KVK से पुष्टि करें।', 'फसल चक्र अपनाएं; अगले मौसम उसी खेत में टमाटर/आलू न लगाएं।'] } },
    { name: 'Leaf Curl Virus', hi: 'पत्ता मरोड़ विषाणु', pathogen: 'ToLCV (whitefly-borne)',
      symptoms: { en: 'Leaves curl upward, become thick and small; plant growth stunted.', hi: 'पत्ते ऊपर की ओर मुड़ते, मोटे और छोटे हो जाते हैं; पौधे की बढ़त रुकती है।' },
      steps: { en: ['Uproot and destroy infected plants early.', 'Control whitefly with yellow sticky traps.', 'Use resistant varieties next season.'],
               hi: ['संक्रमित पौधे जल्दी उखाड़कर नष्ट करें।', 'पीले चिपचिपे ट्रैप से सफ़ेद मक्खी नियंत्रित करें।', 'अगले मौसम रोग-रोधी किस्में लगाएं।'] } },
  ],
  wheat: [
    { name: 'Yellow Rust', hi: 'पीला रतुआ', pathogen: 'Puccinia striiformis',
      symptoms: { en: 'Yellow powdery stripes along the leaf veins.', hi: 'पत्तों की नसों के साथ पीली पाउडर जैसी धारियां।' },
      steps: { en: ['Inspect the field in patches; act early.', 'Spray propiconazole 25 EC as per ICAR advisory dose.', 'Report outbreaks to the agriculture department.'],
               hi: ['खेत में जगह-जगह जांच करें; जल्दी कार्रवाई करें।', 'ICAR सलाह अनुसार प्रोपिकोनाज़ोल 25 EC का छिड़काव करें।', 'प्रकोप की सूचना कृषि विभाग को दें।'] } },
  ],
  potato: [
    { name: 'Late Blight', hi: 'पछेती झुलसा', pathogen: 'Phytophthora infestans',
      symptoms: { en: 'Water-soaked dark patches on leaves, white mould underneath in humid weather.', hi: 'पत्तों पर पानी से भीगे गहरे धब्बे, नमी में नीचे सफ़ेद फफूंद।' },
      steps: { en: ['Stop irrigation for a few days if the field is wet.', 'Spray a recommended fungicide immediately.', 'Destroy infected haulms before harvest.'],
               hi: ['खेत गीला हो तो कुछ दिन सिंचाई रोकें।', 'तुरंत अनुशंसित फफूंदनाशक का छिड़काव करें।', 'कटाई से पहले संक्रमित डंठल नष्ट करें।'] } },
  ],
  cotton: [
    { name: 'Bacterial Blight', hi: 'जीवाणु झुलसा', pathogen: 'Xanthomonas citri pv. malvacearum',
      symptoms: { en: 'Angular water-soaked spots that turn brown; black arm on stems.', hi: 'कोणीय पानी से भीगे धब्बे जो भूरे हो जाते हैं; तने पर काले निशान।' },
      steps: { en: ['Use treated seed.', 'Spray copper oxychloride + streptocycline as advised by KVK.', 'Remove crop debris after harvest.'],
               hi: ['उपचारित बीज का प्रयोग करें।', 'KVK की सलाह से कॉपर ऑक्सीक्लोराइड + स्ट्रेप्टोसाइक्लिन छिड़कें।', 'कटाई के बाद फसल अवशेष हटाएं।'] } },
  ],
}

export const DOCTOR_CROPS = Object.keys(DISEASES)

export function mockDiagnosis(crop, quality) {
  const list = DISEASES[crop] ?? DISEASES.tomato
  const d = list[Math.floor(Math.random() * list.length)]
  let confidence = 0.78 + Math.random() * 0.17
  if (quality && !quality.ok) confidence = 0.35 + Math.random() * 0.2
  const uncertain = confidence < 0.6
  return {
    id: `scan_${Date.now()}`,
    crop,
    disease: uncertain ? null : d.name,
    diseaseHi: uncertain ? null : d.hi,
    pathogen: uncertain ? null : d.pathogen,
    confidence: Number(confidence.toFixed(2)),
    uncertain,
    alternatives: uncertain ? list.map((x) => ({ name: x.name, hi: x.hi })) : list.filter((x) => x !== d).map((x) => ({ name: x.name, hi: x.hi, confidence: 0.06 })),
    symptoms: d.symptoms,
    steps: d.steps,
    source: 'ICAR crop protection advisories (demo excerpt)',
    model: 'demo — connect ml-service EfficientNet-B0',
    createdAt: new Date().toISOString(),
  }
}

export const DEMO_SCANS = [
  { id: 's1', crop: 'wheat', disease: 'Yellow Rust', diseaseHi: 'पीला रतुआ', confidence: 0.91, createdAt: '2026-12-15T07:20:00Z' },
  { id: 's2', crop: 'tomato', disease: 'Early Blight', diseaseHi: 'अगेती झुलसा', confidence: 0.84, createdAt: '2026-12-09T10:05:00Z' },
  { id: 's3', crop: 'tomato', disease: null, confidence: 0.42, uncertain: true, createdAt: '2026-12-02T16:40:00Z' },
]

// ---------- Market ----------
export const MARKET_CROPS = {
  wheat:   { hi: 'गेहूं',  base: 2480, msp: 2425 },
  mustard: { hi: 'सरसों', base: 5920, msp: 5950 },
  soybean: { hi: 'सोयाबीन', base: 4510, msp: 4892 },
  gram:    { hi: 'चना',   base: 5640, msp: 5650 },
  garlic:  { hi: 'लहसुन', base: 9800, msp: null },
  onion:   { hi: 'प्याज़', base: 1850, msp: null },
}
const MANDIS = [
  { name: 'Chittorgarh', km: 0, offset: 0 },
  { name: 'Nimbahera', km: 32, offset: 55 },
  { name: 'Bhilwara', km: 58, offset: -40 },
  { name: 'Neemuch (MP)', km: 64, offset: 120 },
  { name: 'Kota', km: 165, offset: 180 },
]

function seeded(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}

export function marketData(crop) {
  const c = MARKET_CROPS[crop] ?? MARKET_CROPS.wheat
  const rnd = seeded(crop.split('').reduce((a, ch) => a + ch.charCodeAt(0), 7) * 97)
  const today = new Date()
  let p = c.base * 0.95
  const trend = Array.from({ length: 30 }, (_, i) => {
    p = p + (rnd() - 0.42) * c.base * 0.012
    const d = new Date(today.getTime() - (29 - i) * 864e5)
    return { date: d.toISOString().slice(5, 10), modal: Math.round(p) }
  })
  const latest = trend.at(-1).modal
  const mandis = MANDIS.map((m) => {
    const modal = Math.round(latest + m.offset + (rnd() - 0.5) * c.base * 0.02)
    return { mandi: m.name, distanceKm: m.km, min: Math.round(modal * 0.94), max: Math.round(modal * 1.05), modal, arrivalsQtl: Math.round(200 + rnd() * 1800),
      reportedAt: new Date(today.getTime() - (m.km > 100 ? 2 : 1) * 864e5).toISOString() }
  })
  return { crop, cropHi: c.hi, unit: '₹/quintal', msp: c.msp, trend, mandis, source: 'Demo data — connect Agmarknet (data.gov.in)', fetchedAt: today.toISOString() }
}

// ---------- Assistant (offline answers; real one = Bedrock + RAG) ----------
const KB = [
  { keys: ['yellow', 'पीले', 'पीला', 'पीली'],
    en: 'Tomato leaves can turn yellow for several reasons, such as nutrient deficiency, water problems or disease.\n1. Check soil moisture.\n2. Take photos of both sides of the leaves.\n3. Check soil pH and nutrients.\nUpload a photo in Crop Doctor so I can help identify the possible problem.',
    hi: 'टमाटर के पत्ते पीले होने के कई कारण हो सकते हैं, जैसे पोषक तत्वों की कमी, पानी की समस्या या बीमारी।\n1. मिट्टी की नमी जांचें।\n2. पत्तों के दोनों तरफ की तस्वीर लें।\n3. मिट्टी का pH और पोषक तत्व जांचें।\nफसल डॉक्टर में तस्वीर अपलोड करें, ताकि मैं संभावित समस्या पहचानने में मदद कर सकूं।',
    sources: ['ICAR – Tomato cultivation practices', 'Soil Health Card guidance'], action: '/crop-doctor' },
  { keys: ['wheat', 'गेहूं', 'gehu', 'irrigat', 'सिंचाई', 'पानी'],
    en: 'For wheat, the most critical irrigation is at Crown Root Initiation (21–25 days after sowing). Other key stages: tillering, jointing, flowering, milk and dough stage. On black soil, 4–5 irrigations are usually enough. Check the Irrigation page — it uses your soil moisture and the rain forecast.',
    hi: 'गेहूं में सबसे ज़रूरी सिंचाई ताजमूल अवस्था (बुवाई के 21–25 दिन बाद) पर होती है। बाकी अहम अवस्थाएं: कल्ले निकलना, गांठ बनना, फूल आना, दूधिया और दाना भरना। काली मिट्टी में आमतौर पर 4–5 सिंचाई काफ़ी होती हैं। सिंचाई पेज देखें — वह आपकी मिट्टी की नमी और बारिश के अनुमान से सलाह देता है।',
    sources: ['ICAR-IIWBR Wheat package of practices'], action: '/irrigation' },
  { keys: ['mustard', 'सरसों', 'aphid', 'माहू', 'चेपा'],
    en: 'Aphids (mahu) are the main pest of mustard in December–January. Check 10 plants: if the central shoot has 1 cm of aphids on many plants, act. Spray early morning, not before rain. Prefer neem-based products first; use chemicals only at the dose your KVK recommends.',
    hi: 'दिसंबर–जनवरी में सरसों का मुख्य कीट माहू (चेपा) है। 10 पौधे जांचें: अगर कई पौधों की मुख्य टहनी पर 1 सेमी तक माहू हो, तो उपाय करें। सुबह जल्दी छिड़काव करें, बारिश से पहले नहीं। पहले नीम आधारित दवा अपनाएं; रसायन केवल KVK की बताई मात्रा में।',
    sources: ['ICAR-DRMR Mustard pest management'], action: '/weather' },
  { keys: ['price', 'भाव', 'mandi', 'मंडी', 'बेच', 'sell'],
    en: 'Check the Mandi Prices page for today’s modal prices in nearby mandis and the 30-day trend. Compare transport cost with the price difference before choosing a farther mandi, and check if your crop is being procured at MSP.',
    hi: 'मंडी भाव पेज पर नज़दीकी मंडियों का आज का भाव और 30 दिन का रुझान देखें। दूर की मंडी चुनने से पहले भाड़े और भाव के अंतर की तुलना करें, और देखें कि आपकी फसल MSP पर ख़रीदी जा रही है या नहीं।',
    sources: ['Agmarknet', 'CACP MSP notification'], action: '/market' },
  { keys: ['urea', 'यूरिया', 'fertil', 'खाद', 'dap'],
    en: 'Apply fertiliser based on your Soil Health Card. For wheat, a common split is: half nitrogen + full phosphorus and potash at sowing, the remaining nitrogen at first irrigation. Do not apply urea on dry soil or just before heavy rain.',
    hi: 'खाद अपने मृदा स्वास्थ्य कार्ड के आधार पर डालें। गेहूं में आम तौर पर: बुवाई पर आधी नाइट्रोजन + पूरा फ़ॉस्फ़ोरस और पोटाश, बाकी नाइट्रोजन पहली सिंचाई पर। सूखी मिट्टी में या तेज़ बारिश से ठीक पहले यूरिया न डालें।',
    sources: ['Soil Health Card scheme guidance', 'ICAR fertiliser recommendations'], action: '/crop-recommendation' },
]

export function assistantReply(message, lang) {
  const q = message.toLowerCase()
  const hit = KB.find((k) => k.keys.some((kw) => q.includes(kw)))
  const useHi = lang !== 'en'
  if (!hit) {
    return {
      reply: useHi
        ? 'मैं अभी डेमो मोड में हूं और इस सवाल का सत्यापित जवाब मेरे पास नहीं है। कृपया फसल, समस्या और अपने ज़िले का नाम बताएं, या नज़दीकी कृषि विज्ञान केंद्र (KVK) से संपर्क करें।'
        : 'I am in demo mode and do not have a verified answer for this yet. Please tell me the crop, the problem and your district, or contact your nearest Krishi Vigyan Kendra (KVK).',
      sources: [],
      grounded: false,
    }
  }
  return { reply: useHi ? hit.hi : hit.en, sources: hit.sources, action: hit.action, grounded: true }
}
