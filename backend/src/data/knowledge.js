// Curated agricultural knowledge base (blueprint §09 RAG). Each passage cites its source.
// Demo excerpts paraphrased for the hackathon — replace with reviewed ICAR / KVK / Soil Health Card
// documents, ideally indexed in an Amazon Bedrock Knowledge Base (S3 → embeddings → vector store).
export const PASSAGES = [
  { id: 'icar-tomato-yellowing', source: 'ICAR – Tomato cultivation practices', tags: ['tomato', 'yellow', 'leaves', 'nutrient', 'टमाटर', 'पीले'],
    text: 'Yellowing of tomato leaves can come from nitrogen or magnesium deficiency, over- or under-watering, or diseases such as early blight, Septoria leaf spot, Fusarium wilt and leaf curl virus. Check soil moisture first, inspect both sides of the leaf for spots, rings or insects, and test soil pH (ideal 6.0–7.0). Older lower leaves yellowing evenly usually points to nitrogen deficiency; yellowing with brown concentric rings suggests early blight.' },
  { id: 'icar-tomato-early-blight', source: 'ICAR – Tomato disease management', tags: ['tomato', 'early blight', 'alternaria', 'fungicide'],
    text: 'Early blight (Alternaria solani): remove infected lower leaves, avoid overhead irrigation, keep plants staked, and spray a recommended fungicide such as mancozeb or chlorothalonil at label dose at 10–15 day intervals. Rotate away from solanaceous crops for two seasons.' },
  { id: 'iiwbr-wheat-irrigation', source: 'ICAR-IIWBR Wheat package of practices', tags: ['wheat', 'irrigation', 'crown root', 'गेहूं', 'सिंचाई', 'पानी'],
    text: 'Wheat irrigation: the most critical stage is crown root initiation (CRI), 21–25 days after sowing. Other important stages are tillering (40–45 DAS), jointing (60–65 DAS), flowering (80–85 DAS), milk (100–105 DAS) and dough (115–120 DAS). With limited water give priority to CRI, then flowering. Heavy black soils usually need 4–5 irrigations; light soils need more frequent, lighter irrigations.' },
  { id: 'drmr-mustard-aphid', source: 'ICAR-DRMR Mustard pest management', tags: ['mustard', 'aphid', 'mahu', 'सरसों', 'माहू', 'चेपा'],
    text: 'Mustard aphid (Lipaphis erysimi) peaks in late December–January in cloudy, humid weather. Economic threshold: 10% of plants infested, or 26–28 aphids per 10 cm central shoot. Prefer early sowing, remove infested twigs, and use neem seed kernel extract 5%. If chemical control is needed, use an insecticide recommended by the state agriculture department at label dose, spraying in the afternoon to protect pollinators, and not before rain.' },
  { id: 'shc-fertiliser-wheat', source: 'Soil Health Card scheme guidance', tags: ['fertiliser', 'urea', 'dap', 'nitrogen', 'खाद', 'यूरिया'],
    text: 'Apply fertiliser according to the Soil Health Card. For irrigated wheat a common recommendation is 120:60:40 kg/ha N:P2O5:K2O — half the nitrogen and all phosphorus and potash at sowing, the remaining nitrogen at first irrigation. Do not broadcast urea on dry soil or just before heavy rain; losses increase.' },
  { id: 'soil-ph', source: 'Soil Health Card scheme guidance', tags: ['ph', 'soil', 'alkaline', 'acidic', 'gypsum', 'मिट्टी'],
    text: 'Most field crops prefer soil pH 6.0–7.5. Alkaline soils above pH 8.5 benefit from gypsum as per soil test and organic matter; acidic soils below 5.5 need liming. Black cotton soils of Rajasthan and Madhya Pradesh are often mildly alkaline (7.5–8.5) and hold water well.' },
  { id: 'irrigation-best-practice', source: 'ICAR-IIWM irrigation best practices', tags: ['irrigation', 'drip', 'water', 'moisture', 'सिंचाई'],
    text: 'Irrigate based on soil moisture, not fixed calendars. Irrigate early morning or evening to reduce evaporation. Skip irrigation if 10 mm or more rain is forecast in the next 48 hours. Drip irrigation saves 30–50% water for vegetables and orchards. Never let pumps run unattended without a cut-off.' },
  { id: 'market-msp', source: 'Agmarknet & CACP MSP notification', tags: ['price', 'mandi', 'msp', 'sell', 'भाव', 'मंडी', 'बेच'],
    text: 'Compare modal prices across nearby mandis on Agmarknet before selling, and subtract transport and handling cost from any price difference. When market prices fall below the Minimum Support Price, check whether government procurement at MSP is open in your district and register in advance.' },
  { id: 'kvk-contact', source: 'Krishi Vigyan Kendra network / Kisan Call Centre', tags: ['help', 'expert', 'kvk', 'call'],
    text: 'For field visits and confirmation of diagnosis, farmers can contact their district Krishi Vigyan Kendra or call the Kisan Call Centre at 1800-180-1551 (toll free, local languages).' },
]
