const GOOGLE_ITC_MAP = {
  'Hindi (हिन्दी)': 'hi-t-i0-und',
  'Bengali (বাংলা)': 'bn-t-i0-und',
  'Marathi (मराठी)': 'mr-t-i0-und',
  'Telugu (తెలుగు)': 'te-t-i0-und',
  'Tamil (தமிழ்)': 'ta-t-i0-und',
  'Gujarati (ગુજરાતી)': 'gu-t-i0-und',
  'Urdu (اردو)': 'ur-t-i0-und',
  'Kannada (ಕನ್ನಡ)': 'kn-t-i0-und',
  'Odia (ଓଡ଼ିଆ)': 'or-t-i0-und',
  'Malayalam (മലയാളം)': 'ml-t-i0-und',
  'Punjabi (ਪੰਜਾਬੀ)': 'pa-t-i0-und',
  'Assamese (অসমীয়া)': 'as-t-i0-und',
};

// High-frequency crisis & everyday phonetic words per language for instant offline suggestions
const LOCAL_PHONETIC_LEXICON = {
  'Hindi (हिन्दी)': {
    paani: ['पानी'],
    pani: ['पानी'],
    baadh: ['बाढ़'],
    badh: ['बाढ़'],
    madad: ['मदद'],
    bachao: ['बचाओ'],
    aag: ['आग'],
    khoon: ['खून'],
    khun: ['खून'],
    behosh: ['बेहोश'],
    takkar: ['टक्कर'],
    durghatna: ['दुर्घटना'],
    sadak: ['सड़क'],
    gadi: ['गाड़ी'],
    gaadi: ['गाड़ी'],
    hospital: ['अस्पताल', 'हॉस्पिटल'],
    aspatal: ['अस्पताल'],
    ambulance: ['एम्बुलेंस'],
    police: ['पुलिस'],
    jaldi: ['जल्दी'],
    bhejo: ['भेजो'],
    fansa: ['फंसा'],
    fanse: ['फंसे'],
    log: ['लोग'],
    bachche: ['बच्चे'],
    buzurg: ['बुजुर्ग'],
    bijli: ['बिजली'],
    taar: ['तार'],
    dard: ['दर्द'],
    saans: ['सांस'],
    namaste: ['नमस्ते'],
    ghar: ['घर'],
    chhat: ['छत'],
  },
  'Marathi (मराठी)': {
    paani: ['पाणी'],
    pani: ['पाणी'],
    madat: ['मदत'],
    madad: ['मदत'],
    bachav: ['बचाव'],
    aag: ['आग'],
    rakta: ['रक्त'],
    apghat: ['अपघात'],
    rasta: ['रस्ता'],
    hospital: ['रुग्णालय', 'हॉस्पिटल'],
    ambulance: ['रुग्णवाहिका', 'ॲम्ब्युलन्स'],
    police: ['पोलीस'],
    lavkar: ['लवकर'],
    pathva: ['पाठवा'],
    vyakti: ['व्यक्ती'],
    loka: ['लोका'],
    bijli: ['वीज'],
    ghar: ['घर'],
  },
  'Bengali (বাংলা)': {
    jol: ['জল'],
    jal: ['জল'],
    bonya: ['বন্যা'],
    sahajjo: ['সাহায্য'],
    bachao: ['বাঁচাও'],
    agun: ['আগুন'],
    rokto: ['রক্ত'],
    durghotona: ['দুর্ঘটনা'],
    rasta: ['রাস্তা'],
    gari: ['গাড়ি'],
    hospital: ['হাসপাতাল'],
    ambulance: ['অ্যাম্বুলেন্স'],
    police: ['পুলিশ'],
    taratari: ['তাড়াতাড়ি'],
    pathan: ['পাঠান'],
    atke: ['আটকে'],
    bristi: ['বৃষ্টি'],
    biddut: ['বিদ্যুৎ'],
    barir: ['বাড়ির'],
  },
  'Assamese (অসমীয়া)': {
    pani: ['পানী'],
    banpani: ['বানপানী'],
    xohay: ['সহায়'],
    jui: ['জুই'],
    tez: ['তেজ'],
    durghotona: ['দুৰ্ঘটনা'],
    rasta: ['ৰাস্তা'],
    hospital: ['চিকিৎসালয়'],
    police: ['আৰক্ষী'],
  },
  'Tamil (தமிழ்)': {
    thanni: ['தண்ணீர்'],
    thanneer: ['தண்ணீர்'],
    vellam: ['வெள்ளம்'],
    puyal: ['புயல்'],
    udavi: ['உதவி'],
    uthavi: ['உதவி'],
    thee: ['தீ'],
    ratham: ['ரத்தம்'],
    raththam: ['ரத்தம்'],
    vibathu: ['விபத்து'],
    maram: ['மரம்'],
    minsaaram: ['மின்சாரம்'],
    kambi: ['கம்பி'],
    vali: ['வலி'],
    moochu: ['மூச்சு'],
    hospital: ['மருத்துவமனை'],
    ambulance: ['ஆம்புலன்ஸ்'],
    police: ['காவல்துறை'],
    kaayam: ['காயம்'],
  },
  'Telugu (తెలుగు)': {
    neellu: ['నీళ్లు'],
    varada: ['వరద'],
    sahayam: ['సహాయం'],
    manta: ['మంట'],
    raktham: ['రక్తం'],
    pramadam: ['ప్రమాదం'],
    rodd: ['రోడ్డు'],
    hospital: ['ఆసుపత్రి'],
    ambulance: ['అంబులెన్స్'],
    police: ['పోలీసు'],
    noppi: ['నొప్పి'],
    gaayam: ['గాయం'],
  },
  'Kannada (ಕನ್ನಡ)': {
    neeru: ['ನೀರು'],
    pravaaha: ['ಪ್ರವಾಹ'],
    sahaya: ['ಸಹಾಯ'],
    benki: ['ಬೆಂಕಿ'],
    raktha: ['ರಕ್ತ'],
    apaghaata: ['ಅಪಘಾತ'],
    raste: ['ರಸ್ತೆ'],
    hospital: ['ಆಸ್ಪತ್ರೆ'],
    ambulance: ['ಆಂಬ್ಯುಲೆನ್ಸ್'],
    police: ['ಪೊಲೀಸ್'],
    novu: ['ನೋವು'],
  },
  'Malayalam (മലയാളം)': {
    vellam: ['വെള്ളം'],
    vellappokkam: ['വെള്ളപ്പൊക്കം'],
    sahayam: ['സഹായം'],
    thee: ['തീ'],
    raktham: ['രക്തം'],
    apakadam: ['അപകടം'],
    road: ['റോഡ്'],
    hospital: ['ആശുപത്രി'],
    ambulance: ['ആംബുലൻസ്'],
    police: ['പോലീസ്'],
    vedana: ['വേദന'],
  },
  'Gujarati (ગુજરાતી)': {
    paani: ['પાણી'],
    pani: ['પાણી'],
    pur: ['પૂર'],
    madad: ['મદદ'],
    aag: ['આગ'],
    lohi: ['લોહી'],
    akasmaat: ['અકસ્માત'],
    rasto: ['રસ્તો'],
    hospital: ['હોસ્પિટલ'],
    ambulance: ['એમ્બ્યુલન્સ'],
    police: ['પોલીસ'],
  },
  'Punjabi (ਪੰਜਾਬੀ)': {
    paani: ['ਪਾਣੀ'],
    pani: ['ਪਾਣੀ'],
    harh: ['ਹੜ੍ਹ'],
    madad: ['ਮਦਦ'],
    agg: ['ਅੱਗ'],
    khoon: ['ਖੂਨ'],
    haadsa: ['ਹਾਦਸਾ'],
    sadak: ['ਸੜਕ'],
    hospital: ['ਹਸਪਤਾਲ'],
    ambulance: ['ਐਂਬੂਲੈਂਸ'],
    police: ['ਪੁਲਿਸ'],
  },
  'Odia (ଓଡ଼ିଆ)': {
    pani: ['ପାଣି'],
    banya: ['ବନ୍ୟା'],
    sahajya: ['ସାହାଯ୍ୟ'],
    nia: ['ନିଆଁ'],
    rakta: ['ରକ୍ତ'],
    durghatana: ['ଦୁର୍ଘଟଣା'],
    rasta: ['ରାସ୍ତା'],
    hospital: ['ଡାକ୍ତରଖାନା'],
    police: ['ପୋଲିସ'],
  },
  'Urdu (اردو)': {
    paani: ['پانی'],
    pani: ['پانی'],
    sailab: ['سیلاب'],
    madad: ['مدد'],
    bachao: ['بچاؤ'],
    aag: ['آگ'],
    khoon: ['خون'],
    hadsa: ['حادثہ'],
    sadak: ['سڑک'],
    hospital: ['ہسپتال'],
    ambulance: ['ایمبولینس'],
    police: ['پولیس'],
    behosh: ['بے ہوش'],
  },
};

// Base phonetic Devanagari / Bengali / Tamil syllable mapper for arbitrary Latin words offline
const SCRIPT_SYLLABLE_MAPS = {
  devanagari: {
    vowels: { a: 'अ', aa: 'आ', i: 'इ', ee: 'ई', u: 'उ', oo: 'ऊ', e: 'ए', ai: 'ऐ', o: 'ओ', au: 'औ' },
    matras: { a: '', aa: 'ा', i: 'ि', ee: 'ी', u: 'ु', oo: 'ू', e: 'े', ai: 'ै', o: 'ो', au: 'ौ' },
    consonants: {
      kh: 'ख', gh: 'घ', chh: 'छ', ch: 'च', jh: 'झ', th: 'थ', dh: 'ध', ph: 'फ', bh: 'भ', sh: 'श',
      k: 'क', g: 'ग', j: 'ज', t: 'त', d: 'द', n: 'न', p: 'प', f: 'फ', b: 'ब', m: 'म',
      y: 'य', r: 'र', l: 'ल', v: 'व', w: 'व', s: 'स', h: 'ह',
    },
  },
  bengali: {
    vowels: { a: 'অ', aa: 'আ', i: 'ই', ee: 'ঈ', u: 'উ', oo: 'ঊ', e: 'এ', ai: 'ঐ', o: 'ও', au: 'ঔ' },
    matras: { a: '', aa: 'া', i: 'ি', ee: 'ী', u: 'ু', oo: 'ূ', e: 'ে', ai: 'ৈ', o: 'ো', au: 'ৌ' },
    consonants: {
      kh: 'খ', gh: 'ঘ', chh: 'ছ', ch: 'চ', jh: 'ঝ', th: 'থ', dh: 'ধ', ph: 'ফ', bh: 'ভ', sh: 'শ',
      k: 'ক', g: 'গ', j: 'জ', t: 'ত', d: 'দ', n: 'ন', p: 'প', f: 'ফ', b: 'ব', m: 'ম',
      y: 'য', r: 'র', l: 'ল', v: 'ভ', w: 'ও', s: 'স', h: 'হ',
    },
  },
  tamil: {
    vowels: { a: 'அ', aa: 'ஆ', i: 'இ', ee: 'ஈ', u: 'உ', oo: 'ஊ', e: 'எ', ai: 'ஐ', o: 'ஒ', au: 'ஔ' },
    matras: { a: '', aa: 'ா', i: 'ி', ee: 'ீ', u: 'ு', oo: 'ூ', e: 'ெ', ai: 'ை', o: 'ொ', au: 'ௌ' },
    consonants: {
      ch: 'ச', th: 'த', sh: 'ஷ', ng: 'ங',
      k: 'க', g: 'க', j: 'ஜ', t: 'ட', d: 'ட', n: 'ந', p: 'ப', b: 'ப', m: 'ம',
      y: 'ய', r: 'ர', l: 'ல', v: 'வ', w: 'வ', s: 'ச', h: 'ஹ',
    },
  },
};

const LANGUAGE_TO_MAP = {
  'Hindi (हिन्दी)': 'devanagari',
  'Marathi (मराठी)': 'devanagari',
  'Bengali (বাংলা)': 'bengali',
  'Assamese (অসমীয়া)': 'bengali',
  'Tamil (தமிழ்)': 'tamil',
};

function phoneticMapWord(word, scriptKey) {
  const table = SCRIPT_SYLLABLE_MAPS[scriptKey];
  if (!table) return null;

  const lower = word.toLowerCase();
  const consKeys = Object.keys(table.consonants).sort((a, b) => b.length - a.length);
  const vowelKeys = Object.keys(table.vowels).sort((a, b) => b.length - a.length);

  let idx = 0;
  let out = '';

  while (idx < lower.length) {
    const rest = lower.slice(idx);
    const matchedCons = consKeys.find((k) => rest.startsWith(k));

    if (matchedCons) {
      out += table.consonants[matchedCons];
      idx += matchedCons.length;
      const afterCons = lower.slice(idx);
      const matchedVowel = vowelKeys.find((v) => afterCons.startsWith(v));
      if (matchedVowel) {
        out += table.matras[matchedVowel];
        idx += matchedVowel.length;
      }
      continue;
    }

    const matchedVowel = vowelKeys.find((v) => rest.startsWith(v));
    if (matchedVowel) {
      out += table.vowels[matchedVowel];
      idx += matchedVowel.length;
      continue;
    }

    idx += 1;
  }

  return out || null;
}

export function isPhoneticLanguageSupported(languageLabel) {
  return Boolean(GOOGLE_ITC_MAP[languageLabel]);
}

export function getLocalPhoneticSuggestions(word, languageLabel) {
  if (!word || !isPhoneticLanguageSupported(languageLabel)) return [];
  const clean = word.trim().toLowerCase();
  if (!clean) return [];

  const results = [];
  const lexicon = LOCAL_PHONETIC_LEXICON[languageLabel] || {};

  if (lexicon[clean]) {
    results.push(...lexicon[clean]);
  }

  // Prefix matches from crisis lexicon
  for (const [key, values] of Object.entries(lexicon)) {
    if (key.startsWith(clean) && key !== clean) {
      results.push(...values);
    }
  }

  const mapKey = LANGUAGE_TO_MAP[languageLabel];
  if (mapKey) {
    const mapped = phoneticMapWord(clean, mapKey);
    if (mapped) results.push(mapped);
  }

  return [...new Set(results)].slice(0, 4);
}

export async function fetchPhoneticSuggestions(word, languageLabel, { isOnline = true, signal } = {}) {
  const local = getLocalPhoneticSuggestions(word, languageLabel);
  const itc = GOOGLE_ITC_MAP[languageLabel];

  if (!isOnline || !itc || !word || word.length < 2) {
    return local;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1100);
    if (signal) {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    const url = `https://inputtools.google.com/request?text=${encodeURIComponent(
      word
    )}&itc=${encodeURIComponent(itc)}&num=4&cp=0&cs=1&ie=utf-8&oe=utf-8`;

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) return local;
    const data = await res.json();
    const remote =
      Array.isArray(data) &&
      data[0] === 'SUCCESS' &&
      Array.isArray(data[1]?.[0]?.[1])
        ? data[1][0][1]
        : [];

    return [...new Set([...remote, ...local])].slice(0, 4);
  } catch {
    return local;
  }
}

export function extractActiveLatinWord(text, caretPos) {
  const pos = typeof caretPos === 'number' ? caretPos : text.length;
  const before = text.slice(0, pos);
  const match = before.match(/([a-zA-Z]{2,})$/);
  if (!match) return null;
  return {
    word: match[1],
    start: pos - match[1].length,
    end: pos,
  };
}
