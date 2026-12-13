const SCRIPT_PATTERNS = [
  { name: 'Hindi (हिन्दी)', regex: /[\u0900-\u0963\u0966-\u097F]/g },
  { name: 'Bengali (বাংলা)', regex: /[\u0980-\u09FF]/g },
  { name: 'Tamil (தமிழ்)', regex: /[\u0B80-\u0BFF]/g },
  { name: 'Telugu (తెలుగు)', regex: /[\u0C00-\u0C7F]/g },
  { name: 'Gujarati (ગુજરાતી)', regex: /[\u0A80-\u0AFF]/g },
  { name: 'Kannada (ಕನ್ನಡ)', regex: /[\u0C80-\u0CFF]/g },
  { name: 'Malayalam (മലയാളം)', regex: /[\u0D00-\u0D7F]/g },
  { name: 'Odia (ଓଡ଼ିଆ)', regex: /[\u0B00-\u0B7F]/g },
  { name: 'Punjabi (ਪੰਜਾਬੀ)', regex: /[\u0A00-\u0A7F]/g },
  { name: 'Urdu (اردو)', regex: /[\u0600-\u06FF]/g },
];

const ROMANIZED_HINDI_HINTS =
  /\b(baadh|durghatna|paani|pani|madad|bachao|aag|khoon|behosh|takkar|sadak|gadi|gaadi|fas|fansa|jaldi|bhejo|doob)\b/i;
const ROMANIZED_TAMIL_HINTS =
  /\b(vellam|thanni|udavi|kaayam|ratham|maram|minsaaram|puyal|valikuthu|moochu)\b/i;
const ROMANIZED_BENGALI_HINTS =
  /\b(bonya|jol|sahajjo|agun|rokto|bristi|atke|bhasha|durghotona)\b/i;

const REGIONAL_PLANS = {
  'Hindi (हिन्दी)': [
    'प्रभावित लोगों को तुरंत सुरक्षित, ऊंचे या खुले स्थान पर ले जाएं।',
    'नीचे दिए गए सत्यापित आपातकालीन नंबर (112 / 108 / 101) पर तुरंत कॉल करें।',
    'रिस्पॉन्डर्स को सटीक लैंडमार्क और GPS लोकेशन साझा करें।',
    'टूटे बिजली के तारों, गहरे पानी या अस्थिर ढांचों से दूर रहें।',
    'गंभीर रूप से घायल या बेहोश व्यक्ति को बिना मेडिकल मदद के न हिलाएं।',
  ],
  'Tamil (தமிழ்)': [
    'பாதிக்கப்பட்டவர்களை உடனடியாக பாதுகாப்பான, உயரமான அல்லது திறந்த இடத்திற்கு மாற்றவும்.',
    'கீழே உள்ள சரிபார்க்கப்பட்ட அவசர உதவி எண்களை (112 / 108 / 101) உடனடியாக அழைக்கவும்.',
    'மீட்புக் குழுவினருக்கு துல்லியமான அடையாளம் மற்றும் GPS இருப்பிடத்தை பகிரவும்.',
    'அறுந்த மின் கம்பிகள், தேங்கிய நீர் மற்றும் சேதமடைந்த கட்டிடங்களிலிருந்து விலகி இருங்கள்.',
    'நெஞ்சு வலி அல்லது பலத்த காயம் உள்ளவர்களை அசைக்காமல் சுவாசத்தைக் கண்காணிக்கவும்.',
  ],
  'Bengali (বাংলা)': [
    'আটকে পড়া মানুষদের দ্রুত নিরাপদ ও উঁচু স্থানে সরিয়ে নিয়ে যান।',
    'নিচে দেওয়া যাচাইকৃত জরুরি হেল্পলাইন নম্বরে (112 / 108 / 101) অবিলম্বে কল করুন।',
    'উদ্ধারকারী দলকে সঠিক ল্যান্ডमार्ক এবং GPS লোকেশন পাঠান।',
    'ছেঁড়া বৈদ্যুতিক তার, ট্রান্সফরমার এবং গভীর জল থেকে নিরাপদ দূরত্ব বজায় রাখুন।',
    'আহত বা অসুস্থ ব্যক্তিদের প্রাথমিক সুরক্ষা নিশ্চিত করে অ্যাম্বুলেন্স আসা পর্যন্ত পর্যবেক্ষণে রাখুন।',
  ],
  'Marathi (मराठी)': [
    'प्रभावित लोकांना तात्काळ सुरक्षित आणि उंच किंवा मोकळ्या जागेवर हलवा.',
    'खालील सत्यापित आपत्कालीन हेल्पलाइन क्रमांकावर (112 / 108 / 101) कॉल करा.',
    'मदत पथकाला अचूक ठिकाण आणि GPS लोकेशन पाठवा.',
    'तुटलेल्या वीज तारा आणि साचलेल्या पाण्यापासून दूर राहा.',
  ],
  'Telugu (తెలుగు)': [
    'బాధితులను వెంటనే సురక్షితమైన, ఎత్తైన లేదా ఖాళీ ప్రదేశానికి తరలించండి.',
    'కింద ఉన్న ధృవీకరించబడిన అత్యవసర నంబర్లకు (112 / 108 / 101) వెంటనే కాల్ చేయండి.',
    'సహాయక బృందాలకు ఖచ్చితమైన ల్యాండ్‌మార్క్ మరియు GPS లొకేషన్ పంపండి.',
    'తెగిన విద్యుత్ తీగలు మరియు లోతైన నీటి నుండి దూరంగా ఉండండి.',
  ],
  'Gujarati (ગુજરાતી)': [
    'અસરગ્રસ્ત લોકોને તાત્કાલિક સુરક્ષિત, ઊંચી કે ખુલ્લી જગ્યાએ ખસેડો.',
    'નીચે આપેલા પ્રમાણિત ઇમરજન્સી નંબર (112 / 108 / 101) પર તરત કોલ કરો.',
    'બચાવ ટીમને ચોક્કસ સરનામું અને GPS લોકેશન મોકલો.',
    'તૂટેલા વીજ વાયરો અને ભરાયેલા પાણીથી દૂર રહો.',
  ],
  'Kannada (ಕನ್ನಡ)': [
    'ತೊಂದರೆಗೆ ಸಿಲುಕಿದವರನ್ನು ತಕ್ಷಣ ಸುರಕ್ಷಿತ ಮತ್ತು ಎತ್ತರದ ಸ್ಥಳಕ್ಕೆ ಸ್ಥಳಾಂತರಿಸಿ.',
    'ಕೆಳಗಿನ ಪರಿಶೀಲಿಸಿದ ತುರ್ತು ಸಹಾಯವಾಣಿಗಳಿಗೆ (112 / 108 / 101) ತಕ್ಷಣ ಕರೆ ಮಾಡಿ.',
    'ರಕ್ಷಣಾ ತಂಡಕ್ಕೆ ನಿಖರವಾದ ಗುರುತು ಮತ್ತು GPS ಸ್ಥಳವನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.',
    'ತುಂಡಾದ ವಿದ್ಯುತ್ ತಂತಿಗಳು ಮತ್ತು ಆಳವಾದ ನೀರಿನಿಂದ ದೂರವಿರಿ.',
  ],
  'Malayalam (മലയാളം)': [
    'ബാധിതരെ ഉടൻ തന്നെ സുരക്ഷിതവും ഉയർന്നതുമായ സ്ഥലത്തേക്ക് മാറ്റുക.',
    'താഴെയുള്ള അംഗീകൃത അടിയന്തര നമ്പറുകളിൽ (112 / 108 / 101) ഉടൻ വിളിക്കുക.',
    'രക്ഷാപ്രവർത്തകർക്ക് കൃത്യമായ ലൊക്കേഷനും GPS വിവരങ്ങളും നൽകുക.',
    'പൊട്ടിയ വൈദ്യുതി കമ്പികളിൽ നിന്നും വെള്ളക്കെട്ടിൽ നിന്നും അകന്നു നിൽക്കുക.',
  ],
  'Punjabi (ਪੰਜਾਬੀ)': [
    'ਪ੍ਰਭਾਵਿਤ ਲੋਕਾਂ ਨੂੰ ਤੁਰੰਤ ਸੁਰੱਖਿਅਤ, ਉੱਚੀ ਜਾਂ ਖੁੱਲ੍ਹੀ ਥਾਂ ਤੇ ਲੈ ਜਾਓ।',
    'ਹੇਠਾਂ ਦਿੱਤੇ ਪ੍ਰਮਾਣਿਤ ਐਮਰਜੈਂਸੀ ਨੰਬਰਾਂ (112 / 108 / 101) ਤੇ ਤੁਰੰਤ ਕਾਲ ਕਰੋ।',
    'ਬਚਾਅ ਟੀਮ ਨੂੰ ਸਹੀ ਪਤਾ ਅਤੇ GPS ਲੋਕੇਸ਼ਨ ਭੇਜੋ।',
    'ਟੁੱਟੀਆਂ ਬਿਜਲੀ ਦੀਆਂ ਤਾਰਾਂ ਅਤੇ ਡੂੰਘੇ ਪਾਣੀ ਤੋਂ ਦੂਰ ਰਹੋ।',
  ],
  'Odia (ଓଡ଼ିଆ)': [
    'ପ୍ରଭାବିତ ଲୋକଙ୍କୁ ତୁରନ୍ତ ସୁରକ୍ଷିତ ଏବଂ ଉଚ୍ଚ ସ୍ଥାନକୁ ସ୍ଥାନାନ୍ତର କରନ୍ତୁ।',
    'ତଳେ ଦିଆଯାଇଥିବା ଯାଞ୍ଚ ହୋଇଥିବା ଜରୁରୀକାଳୀନ ନମ୍ବର (112 / 108 / 101) ରେ କଲ୍ କରନ୍ତୁ।',
    'ଉଦ୍ଧାରକାରୀ ଦଳକୁ ସଠିକ୍ ଠିକଣା ଏବଂ GPS ଲୋକେସନ୍ ପଠାନ୍ତୁ।',
    'ଛିଣ୍ଡିଥିବା ବିଦ୍ୟୁତ୍ ତାର ଏବଂ ଗଭୀର ପାଣିରୁ ଦୂରେଇ ରୁହନ୍ତୁ।',
  ],
  'Urdu (اردو)': [
    'متاثرہ افراد کو فوری طور پر محفوظ اور اونچی یا کھلی جگہ منتقل کریں۔',
    'نیچے دیے گئے تصدیق شدہ ہنگامی نمبروں (112 / 108 / 101) پر فوری کال کریں۔',
    'امدادی ٹیم کو درست پتہ اور GPS لوکیشن فراہم کریں۔',
    'ٹوٹے ہوئے بجلی کے تاروں اور گہرے پانی سے دور رہیں۔',
  ],
  'Assamese (অসমীয়া)': [
    'আক্ৰান্ত লোকসকলক ততাতৈয়াকৈ সুৰক্ষিত আৰু ওখ ঠাইলৈ স্থানান্তৰ কৰক।',
    'তলত দিয়া অনুমোদিত জৰুৰীকালীন নম্বৰত (112 / 108 / 101) ফোন কৰক।',
    'উদ্ধাৰকাৰী দলক সঠিক ঠিকনা আৰু GPS অৱস্থান পঠিয়াওক।',
    'ছিঙি যোৱা বিদ্যুৎ তাঁৰ আৰু গভীৰ পানীৰ পৰা আঁতৰি থাকক।',
  ],
};

function detectLanguageOffline(text, preferredLanguage) {
  if (preferredLanguage && preferredLanguage !== 'Auto-Detect') {
    return preferredLanguage;
  }

  let bestMatch = null;
  let maxCount = 0;

  for (const entry of SCRIPT_PATTERNS) {
    const matches = text.match(entry.regex);
    const count = matches ? matches.length : 0;
    if (count > maxCount) {
      maxCount = count;
      bestMatch = entry.name;
    }
  }

  if (bestMatch) {
    return bestMatch;
  }

  if (ROMANIZED_HINDI_HINTS.test(text)) return 'Hinglish (Hindi-English)';
  if (ROMANIZED_TAMIL_HINTS.test(text)) return 'Tanglish (Tamil-English)';
  if (ROMANIZED_BENGALI_HINTS.test(text)) return 'Benglish (Bengali-English)';
  return 'English';
}

function resolveRegionalKey(detectedLanguage, preferredLanguage) {
  const candidates = [preferredLanguage, detectedLanguage].filter(Boolean);
  for (const cand of candidates) {
    if (REGIONAL_PLANS[cand]) return cand;
    if (cand.includes('Hinglish') || cand.includes('Hindi')) return 'Hindi (हिन्दी)';
    if (cand.includes('Tanglish') || cand.includes('Tamil')) return 'Tamil (தமிழ்)';
    if (cand.includes('Benglish') || cand.includes('Bengali')) return 'Bengali (বাংলা)';
  }
  return null;
}

export function runLocalFallbackTriage({
  text = '',
  hasImage = false,
  hasAudio = false,
  preferredLanguage = 'Auto-Detect',
  locationText = '',
  gpsCoords = null,
  failureReason = '',
}) {
  const combined = `${text} ${locationText}`.trim();
  const detectedLanguage = detectLanguageOffline(combined, preferredLanguage);

  const isFlood =
    /(flood|water|submerged|trapped|cyclone|landslide|waterlog|rain|drain|baadh|बाढ़|paani|pani|vellam|வெள்ளம்|puyal|புயல்|thanni|bonya|বন্যা|jol|জল|বৃষ্টি|தண்ணீர்|மரம்)/i.test(
      combined
    );
  const isCrash =
    /(accident|crash|collision|highway|car|truck|bike|bus|hit|durghatna|दुर्घटना|टक्कर|गाड़ियों|हाईवे|takkar|sadak|விபத்து|দুর্ঘটনা|durghotona)/i.test(
      combined
    );
  const isFire =
    /(fire|burn|smoke|spark|transformer|blast|aag|आग|agun|আগুন|தீ|স্পার্কিং|மின் கம்பி)/i.test(
      combined
    );
  const isMaternal =
    /(pregnant|pregnancy|labor|labour|delivery|newborn|infant|maternity|prasav)/i.test(combined);
  const isMedical =
    isMaternal ||
    /(chest pain|breathing|unconscious|bleeding|heart|stroke|ambulance|injured|khoon|खून|behosh|बेहोश|रक्त|rokto|நெஞ்சு வலி|மூச்சு|முதியவருக்கு|रोगी)/i.test(
      combined
    );
  const isMissing = /(missing|lost child|kid|minor|child|পড়ুয়া|children|lapata)/i.test(combined);
  const isWomenSafety = /(harass|assault|stalk|woman|women|unsafe|danger|threat|mahila)/i.test(
    combined
  );
  const isResource = /(shortage|no water|no food|oxygen|medicine|power out|blackout)/i.test(
    combined
  );

  let category = 'Public Safety';
  if (isFlood) category = 'Flood / Disaster';
  else if (isCrash) category = 'Road Accident';
  else if (isMedical) category = 'Medical Emergency';
  else if (isMissing && !isFlood) category = 'Missing Person';
  else if (isResource) category = 'Resource Shortage';

  const hasCriticalCue =
    /(trapped|unconscious|bleeding|chest pain|breathing|spark|transformer|rising rapidly|live wire|electrocut|फंसा|खून|बेहोश|khoon|behosh|நெஞ்சு வலி|மூச்சு|மின் கம்பி|স্পার্কিং|কোমর সমান|4 feet)/i.test(
      combined
    );

  const urgencyLevel = hasCriticalCue
    ? 'CRITICAL'
    : isCrash || isMedical || isFlood || isFire
      ? 'HIGH'
      : 'MODERATE';

  const serviceKeys = ['NATIONAL_EMERGENCY'];
  if (isFlood) serviceKeys.push('DISASTER_MGMT');
  if (isMaternal) serviceKeys.push('MATERNAL_AMBULANCE');
  if (isCrash || isMedical || hasCriticalCue) serviceKeys.push('AMBULANCE');
  if (isFire || isCrash) serviceKeys.push('FIRE');
  if (isCrash || isWomenSafety || isFire || category === 'Public Safety') serviceKeys.push('POLICE');
  if (/(child|children|minor|school|पড়ুয়া|பள்ளி)/i.test(combined)) serviceKeys.push('CHILDLINE');
  if (isWomenSafety) serviceKeys.push('WOMEN_HELPLINE');

  const uniqueServices = [...new Set(serviceKeys)].slice(0, 5);

  const signalsProvided =
    (text.trim() ? 1 : 0) +
    (hasImage ? 1 : 0) +
    (hasAudio ? 1 : 0) +
    (locationText.trim() || (gpsCoords?.lat && gpsCoords?.lng) ? 1 : 0);

  const missingItems = [];
  if (!locationText.trim() && !(gpsCoords?.lat && gpsCoords?.lng)) {
    missingItems.push('Exact landmark or GPS coordinates');
  }
  if (!/\d+/.test(combined)) {
    missingItems.push('Estimated count of affected or injured people');
  }
  if (!isMedical && !isCrash) {
    missingItems.push('Medical status / consciousness of affected persons');
  }
  if (!hasImage) {
    missingItems.push('Scene photo for visual hazard verification');
  }

  const confirmedObservations = [];
  if (text.trim()) {
    confirmedObservations.push(
      `Citizen text preserved verbatim (${detectedLanguage}): "${text.trim().slice(0, 180)}${
        text.trim().length > 180 ? '…' : ''
      }"`
    );
  }
  if (locationText.trim()) {
    confirmedObservations.push(`Reported landmark/area: ${locationText.trim()}`);
  }
  if (gpsCoords?.lat && gpsCoords?.lng) {
    confirmedObservations.push(`GPS coordinates attached: ${gpsCoords.lat}, ${gpsCoords.lng}`);
  }
  if (hasImage) {
    confirmedObservations.push('Image file saved locally in IndexedDB (not AI-analyzed offline).');
  }
  if (hasAudio) {
    confirmedObservations.push('Audio file saved locally in IndexedDB (not AI-analyzed offline).');
  }

  const aiInferences = [
    'Basic Keyword Triage (Offline/Fallback — Not AI) applied because live Gemini inference was unavailable.',
  ];
  if (isFlood) {
    aiInferences.push(
      'Flood/waterlogging keywords indicate potential electrocution, structural, or access hazards requiring responder verification.'
    );
  }
  if (isFire || /spark|wire|மின் கம்பி|স্পার্কিং/i.test(combined)) {
    aiInferences.push(
      'Electrical/fire keywords detected; utility shutoff and fire rescue may be required.'
    );
  }
  if (isCrash || isMedical) {
    aiInferences.push(
      'Medical/trauma keywords detected; rapid EMS evaluation recommended.'
    );
  }

  const verificationQuestions = [
    'Are all affected people currently breathing and conscious, or is anyone trapped?',
    'Is there an active electrical hazard, rising water level, fuel leak, or fire nearby?',
    'Can an ambulance or rescue vehicle reach the exact spot, or is road access blocked?',
  ];

  const actionPlan = [
    'Ensure immediate personal safety and move non-injured persons away from rising water, traffic, or downed wires.',
    'Call 112 (ERSS) immediately or tap the verified helpline cards below.',
    'Share your exact landmark and Google Maps GPS link with responders or nearby volunteers.',
    isCrash || isMedical
      ? 'Do not move anyone with suspected neck/spine injury unless facing fire or rising water; apply gentle pressure to external bleeding.'
      : 'Keep children and elderly residents together on higher ground or a safe indoor area and conserve phone battery.',
    'Once online, use "Re-Analyze with Gemini" in Saved Reports to upgrade this offline keyword triage.',
  ];

  const regionalKey = resolveRegionalKey(detectedLanguage, preferredLanguage);
  const regionalActionPlan =
    regionalKey && regionalKey !== 'English' ? REGIONAL_PLANS[regionalKey] || [] : [];

  const titleMap = {
    'Flood / Disaster': 'Flood & Disaster Keyword Alert',
    'Road Accident': 'Highway / Road Crash Keyword Alert',
    'Medical Emergency': 'Urgent Medical Keyword Alert',
    'Missing Person': 'Missing / Stranded Person Keyword Alert',
    'Resource Shortage': 'Critical Resource Shortage Keyword Alert',
    'Public Safety': 'Public Safety & Hazard Keyword Alert',
  };

  const englishInterpretation = text.trim()
    ? detectedLanguage === 'English'
      ? text.trim()
      : `Offline keyword match (${detectedLanguage}): categorized as ${category} (${urgencyLevel} urgency). Full AI translation requires online Gemini analysis.`
    : 'No text provided; offline media preserved locally for manual sync.';

  const locationSummary = [
    locationText.trim() ? `Landmark: ${locationText.trim()}` : null,
    gpsCoords?.lat && gpsCoords?.lng
      ? `GPS: https://maps.google.com/?q=${gpsCoords.lat},${gpsCoords.lng}`
      : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const dispatchSummary = [
    `[PULSEfuse AI — Basic Keyword Triage (Offline/Fallback — Not AI)]`,
    `INCIDENT: ${titleMap[category] || 'Crisis Report'}`,
    `URGENCY: ${urgencyLevel} | CATEGORY: ${category}`,
    `LANGUAGE: ${detectedLanguage} | COMPLETENESS: ${signalsProvided} of 4 signals provided`,
    locationSummary ? `LOCATION: ${locationSummary}` : 'LOCATION: Not yet attached',
    text.trim() ? `ORIGINAL REPORT: ${text.trim()}` : null,
    `MISSING DETAILS: ${missingItems.join('; ') || 'None flagged'}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    incidentTitle: titleMap[category] || 'Crisis Keyword Triage',
    detectedLanguage,
    category,
    urgencyLevel,
    confidenceScore: text.trim() ? 55 : 30,
    assessmentConfidence: text.trim() && locationSummary ? 'MODERATE' : 'LOW',
    translationConfidence: detectedLanguage === 'English' ? 'NOT_APPLICABLE' : 'LOW',
    evidenceCompleteness: `${signalsProvided} of 4 signals provided`,
    originalInputVerbatim: text.trim(),
    englishInterpretation,
    signalFusion: {
      textSignal: text.trim()
        ? `Offline keyword rules scanned ${text.trim().length} characters (${detectedLanguage}).`
        : 'No text signal provided.',
      visualSignal: hasImage
        ? 'Visual AI analysis unavailable offline — file preserved locally.'
        : 'No visual media provided.',
      audioSignal: hasAudio
        ? 'Audio AI analysis unavailable offline — file preserved locally.'
        : 'No audio signal provided.',
      missingInfoAlert:
        missingItems.length > 0
          ? `Missing dispatch details: ${missingItems.join(', ')}.`
          : 'Core dispatch details present; confirm victim count and access route.',
    },
    confirmedObservations,
    aiInferences,
    verificationQuestions,
    actionPlan,
    regionalActionPlan,
    serviceKeys: uniqueServices,
    dispatchSummary,
    engineMode: 'fallback',
    analysisLabel: 'Basic Keyword Triage (Offline/Fallback — Not AI)',
    fallbackReason: failureReason || 'Offline or API unavailable',
  };
}
