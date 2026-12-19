// Translation dictionaries. Missing keys fall back: raj → hi → en, others → en.
// Rajasthani is text-only for now (blueprint §09) and should be reviewed by a native speaker.

export const LANGUAGES = [
  { code: 'hi', label: 'हिन्दी', speech: 'hi-IN' },
  { code: 'en', label: 'English', speech: 'en-IN' },
  { code: 'gu', label: 'ગુજરાતી', speech: 'gu-IN' },
  { code: 'mr', label: 'मराठी', speech: 'mr-IN' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', speech: 'pa-IN' },
  { code: 'raj', label: 'राजस्थानी', speech: 'hi-IN' },
]

const en = {
  'nav.dashboard': 'Dashboard',
  'nav.farms': 'My Farms',
  'nav.cropDoctor': 'Crop Doctor',
  'nav.recommend': 'Crop Advisor',
  'nav.weather': 'Weather',
  'nav.irrigation': 'Irrigation',
  'nav.market': 'Mandi Prices',
  'nav.assistant': 'AI Assistant',
  'nav.profile': 'Profile',
  'nav.logout': 'Log out',

  'landing.hero1': 'SMART FARMING',
  'landing.hero2': 'in your own language',
  'landing.eyebrow': 'AI farming assistant for Indian farmers',
  'landing.title1': 'Smart decisions.',
  'landing.title2': 'Healthy crops.',
  'landing.title3': 'Better farming.',
  'landing.sub': 'Photograph a leaf, ask a question in your own language, and get advice that fits your soil, your weather and your nearest mandi.',
  'landing.cta': 'Start free',
  'landing.cta2': 'See how it works',
  'landing.login': 'Log in',

  'common.greeting': 'Namaste',
  'common.analyze': 'Analyze',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.loading': 'Loading…',
  'common.demo': 'Demo data',
  'common.live': 'Live',
  'common.updated': 'Updated',
  'common.viewAll': 'View all',
  'common.askVoice': 'Ask by voice',

  'dash.overview': 'Here is your farm today',
  'dash.weather': 'Weather',
  'dash.farms': 'My farms',
  'dash.crops': 'Active crops',
  'dash.soil': 'Soil health',
  'dash.alerts': 'Notifications',
  'dash.quick': 'Quick actions',

  'doctor.title': 'AI Crop Doctor',
  'doctor.sub': 'Upload a clear photo of one affected leaf. We check image quality first, then suggest the likely problem.',
  'doctor.upload': 'Take or upload photo',
  'doctor.crop': 'Crop',
  'doctor.result': 'Diagnosis',
  'doctor.confidence': 'Confidence',
  'doctor.next': 'Suggested next steps',
  'doctor.history': 'Recent scans',
  'doctor.uncertain': 'We are not sure. Please retake the photo in daylight, close to the leaf, or ask your local Krishi Vigyan Kendra.',

  'assistant.title': 'AI Farming Assistant',
  'assistant.placeholder': 'Ask anything about your crops…',
  'assistant.listening': 'Listening…',
  'assistant.sources': 'Sources',
  'assistant.speak': 'Read aloud',

  'rec.title': 'Crop Advisor',
  'rec.sub': 'Enter your soil test values. Scores show how well each crop matches — they are suitability scores, not yield guarantees.',
  'rec.go': 'Recommend crops',

  'weather.title': 'Weather Intelligence',
  'irrigation.title': 'Smart Irrigation',
  'market.title': 'Market Intelligence',
  'farms.title': 'My Farms',
  'profile.title': 'Profile',
}

const hi = {
  'nav.dashboard': 'डैशबोर्ड',
  'nav.farms': 'मेरे खेत',
  'nav.cropDoctor': 'फसल डॉक्टर',
  'nav.recommend': 'फसल सलाह',
  'nav.weather': 'मौसम',
  'nav.irrigation': 'सिंचाई',
  'nav.market': 'मंडी भाव',
  'nav.assistant': 'AI सहायक',
  'nav.profile': 'प्रोफ़ाइल',
  'nav.logout': 'लॉग आउट',

  'landing.hero1': 'स्मार्ट खेती',
  'landing.hero2': 'अपनी भाषा में',
  'landing.eyebrow': 'भारतीय किसानों के लिए AI खेती सहायक',
  'landing.title1': 'सही फ़ैसले।',
  'landing.title2': 'स्वस्थ फसल।',
  'landing.title3': 'बेहतर खेती।',
  'landing.sub': 'पत्ते की फ़ोटो लें, अपनी भाषा में सवाल पूछें, और अपनी मिट्टी, मौसम और नज़दीकी मंडी के हिसाब से सलाह पाएं।',
  'landing.cta': 'मुफ़्त शुरू करें',
  'landing.cta2': 'कैसे काम करता है',
  'landing.login': 'लॉग इन',

  'common.greeting': 'नमस्ते',
  'common.analyze': 'जांच करें',
  'common.save': 'सहेजें',
  'common.cancel': 'रद्द करें',
  'common.loading': 'लोड हो रहा है…',
  'common.demo': 'डेमो डेटा',
  'common.live': 'लाइव',
  'common.updated': 'अपडेट',
  'common.viewAll': 'सब देखें',
  'common.askVoice': 'बोलकर पूछें',

  'dash.overview': 'आज आपके खेत का हाल',
  'dash.weather': 'मौसम',
  'dash.farms': 'मेरे खेत',
  'dash.crops': 'चालू फसलें',
  'dash.soil': 'मिट्टी की सेहत',
  'dash.alerts': 'सूचनाएं',
  'dash.quick': 'जल्दी करें',

  'doctor.title': 'AI फसल डॉक्टर',
  'doctor.sub': 'एक प्रभावित पत्ते की साफ़ फ़ोटो डालें। पहले फ़ोटो की गुणवत्ता जांची जाती है, फिर संभावित समस्या बताई जाती है।',
  'doctor.upload': 'फ़ोटो लें या अपलोड करें',
  'doctor.crop': 'फसल',
  'doctor.result': 'जांच परिणाम',
  'doctor.confidence': 'भरोसा',
  'doctor.next': 'आगे क्या करें',
  'doctor.history': 'पिछली जांचें',
  'doctor.uncertain': 'हमें पक्का नहीं पता। दिन की रोशनी में पत्ते के पास से दोबारा फ़ोटो लें, या नज़दीकी कृषि विज्ञान केंद्र से पूछें।',

  'assistant.title': 'AI खेती सहायक',
  'assistant.placeholder': 'अपनी फसल के बारे में कुछ भी पूछें…',
  'assistant.listening': 'सुन रहे हैं…',
  'assistant.sources': 'स्रोत',
  'assistant.speak': 'सुनें',

  'rec.title': 'फसल सलाह',
  'rec.sub': 'मिट्टी जांच के आंकड़े भरें। स्कोर बताता है कि कौन सी फसल कितनी उपयुक्त है — यह पैदावार की गारंटी नहीं है।',
  'rec.go': 'फसल सुझाएं',

  'weather.title': 'मौसम जानकारी',
  'irrigation.title': 'स्मार्ट सिंचाई',
  'market.title': 'मंडी जानकारी',
  'farms.title': 'मेरे खेत',
  'profile.title': 'प्रोफ़ाइल',
}

const gu = {
  'nav.dashboard': 'ડેશબોર્ડ', 'nav.farms': 'મારા ખેતર', 'nav.cropDoctor': 'પાક ડૉક્ટર', 'nav.recommend': 'પાક સલાહ',
  'nav.weather': 'હવામાન', 'nav.irrigation': 'સિંચાઈ', 'nav.market': 'મંડી ભાવ', 'nav.assistant': 'AI સહાયક', 'nav.profile': 'પ્રોફાઇલ',
  'landing.title1': 'સાચા નિર્ણય.', 'landing.title2': 'સ્વસ્થ પાક.', 'landing.title3': 'વધુ સારી ખેતી.',
  'landing.cta': 'મફત શરૂ કરો', 'landing.hero1': 'સ્માર્ટ ખેતી', 'landing.hero2': 'તમારી ભાષામાં', 'common.greeting': 'નમસ્તે',
}

const mr = {
  'nav.dashboard': 'डॅशबोर्ड', 'nav.farms': 'माझी शेती', 'nav.cropDoctor': 'पीक डॉक्टर', 'nav.recommend': 'पीक सल्ला',
  'nav.weather': 'हवामान', 'nav.irrigation': 'सिंचन', 'nav.market': 'बाजारभाव', 'nav.assistant': 'AI सहाय्यक', 'nav.profile': 'प्रोफाइल',
  'landing.title1': 'योग्य निर्णय.', 'landing.title2': 'निरोगी पिके.', 'landing.title3': 'उत्तम शेती.',
  'landing.cta': 'मोफत सुरू करा', 'landing.hero1': 'स्मार्ट शेती', 'landing.hero2': 'तुमच्या भाषेत', 'common.greeting': 'नमस्कार',
}

const pa = {
  'nav.dashboard': 'ਡੈਸ਼ਬੋਰਡ', 'nav.farms': 'ਮੇਰੇ ਖੇਤ', 'nav.cropDoctor': 'ਫ਼ਸਲ ਡਾਕਟਰ', 'nav.recommend': 'ਫ਼ਸਲ ਸਲਾਹ',
  'nav.weather': 'ਮੌਸਮ', 'nav.irrigation': 'ਸਿੰਚਾਈ', 'nav.market': 'ਮੰਡੀ ਭਾਅ', 'nav.assistant': 'AI ਸਹਾਇਕ', 'nav.profile': 'ਪ੍ਰੋਫਾਈਲ',
  'landing.title1': 'ਸਹੀ ਫ਼ੈਸਲੇ।', 'landing.title2': 'ਸਿਹਤਮੰਦ ਫ਼ਸਲ।', 'landing.title3': 'ਬਿਹਤਰ ਖੇਤੀ।',
  'landing.cta': 'ਮੁਫ਼ਤ ਸ਼ੁਰੂ ਕਰੋ', 'landing.hero1': 'ਸਮਾਰਟ ਖੇਤੀ', 'landing.hero2': 'ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ', 'common.greeting': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
}

const raj = {
  'common.greeting': 'खम्मा घणी',
  'nav.farms': 'म्हारा खेत',
  'landing.hero2': 'आपणी भासा में',
  'landing.title3': 'चोखी खेती।',
}

export const DICTS = { en, hi, gu, mr, pa, raj }

export function translate(lang, key) {
  const chain = lang === 'raj' ? ['raj', 'hi', 'en'] : [lang, 'en']
  for (const l of chain) {
    const v = DICTS[l]?.[key]
    if (v) return v
  }
  return key
}
