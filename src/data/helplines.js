export const HELPLINE_LAST_VERIFIED = '2026-12-13';

export const HELPLINE_SOURCE_ATTRIBUTION =
  'Official Government of India directories: MHA Emergency Response Support System (112.gov.in), NDMA (ndma.gov.in), National Health Mission (nhm.gov.in), and Ministry of Women & Child Development (wcd.nic.in).';

export const HELPLINE_STATE_CAVEAT =
  '112 is unified across Indian states/UTs. Availability and routing for 108 (EMS), 102 (Maternal/Child), and 1078 (State Disaster Helpline) vary by state/UT; if a regional number does not connect, dial 112 immediately.';

export const VERIFIED_HELPLINES = {
  NATIONAL_EMERGENCY: {
    key: 'NATIONAL_EMERGENCY',
    name: 'National Emergency Response (ERSS)',
    number: '112',
    desc: 'Primary unified pan-India dispatch for Police, Fire, and Ambulance',
    source: 'MHA ERSS (112.gov.in)',
    stateCaveat: 'Pan-India unified primary number.',
  },
  AMBULANCE: {
    key: 'AMBULANCE',
    name: 'Medical & Ambulance Service',
    number: '108',
    desc: '24/7 emergency medical transport & trauma response',
    source: 'National Health Mission (nhm.gov.in)',
    stateCaveat: 'Operated per state; availability varies by state/UT (fallback: 112).',
  },
  MATERNAL_AMBULANCE: {
    key: 'MATERNAL_AMBULANCE',
    name: 'Maternal & Child Ambulance',
    number: '102',
    desc: 'Free ambulance for pregnant women, newborns & sick infants',
    source: 'National Health Mission (nhm.gov.in)',
    stateCaveat: 'Availability varies by state/UT (fallback: 108 or 112).',
  },
  FIRE: {
    key: 'FIRE',
    name: 'Fire & Rescue Services',
    number: '101',
    desc: 'Fire emergencies, chemical leaks & structural rescue',
    source: 'MHA Fire Services / ERSS',
    stateCaveat: 'Pan-India standard short code (integrated with 112).',
  },
  POLICE: {
    key: 'POLICE',
    name: 'Police Control Room',
    number: '100',
    desc: 'Law enforcement, accidents & public safety threats',
    source: 'State Police / MHA ERSS',
    stateCaveat: 'Pan-India standard short code (integrated with 112).',
  },
  DISASTER_MGMT: {
    key: 'DISASTER_MGMT',
    name: 'NDMA Disaster Management',
    number: '1070',
    altNumber: '1078',
    desc: 'Floods, cyclones, landslides & state/district relief (1070 State, 1078 District)',
    source: 'NDMA (ndma.gov.in)',
    stateCaveat: '1070 (State EOC) and 1078 (District EOC) routing varies by state.',
  },
  CHILDLINE: {
    key: 'CHILDLINE',
    name: 'Childline India Emergency',
    number: '1098',
    desc: 'Children in distress, missing or stranded minors',
    source: 'Ministry of Women & Child Development (wcd.nic.in)',
    stateCaveat: '24/7 pan-India child protection helpline.',
  },
  WOMEN_HELPLINE: {
    key: 'WOMEN_HELPLINE',
    name: 'Women Helpline',
    number: '1091',
    altNumber: '181',
    desc: 'Emergency assistance for women in danger (1091 Police / 181 Universal)',
    source: 'Ministry of Women & Child Development & State Police',
    stateCaveat: '181 & 1091 routing varies by state/UT (fallback: 112).',
  },
};

export const HELPLINE_KEYS = Object.keys(VERIFIED_HELPLINES);

export const SUPPORTED_LANGUAGES = [
  { code: 'auto', label: 'Auto-Detect', nativeName: 'Auto-Detect', speechLang: 'en-IN' },
  { code: 'en', label: 'English', nativeName: 'English', speechLang: 'en-IN' },
  { code: 'hi', label: 'Hindi (हिन्दी)', nativeName: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'bn', label: 'Bengali (বাংলা)', nativeName: 'বাংলা', speechLang: 'bn-IN' },
  { code: 'mr', label: 'Marathi (मराठी)', nativeName: 'मराठी', speechLang: 'mr-IN' },
  { code: 'te', label: 'Telugu (తెలుగు)', nativeName: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'ta', label: 'Tamil (தமிழ்)', nativeName: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'gu', label: 'Gujarati (ગુજરાતી)', nativeName: 'ગુજરાતી', speechLang: 'gu-IN' },
  { code: 'ur', label: 'Urdu (اردو)', nativeName: 'اردو', speechLang: 'ur-IN' },
  { code: 'kn', label: 'Kannada (ಕನ್ನಡ)', nativeName: 'ಕನ್ನಡ', speechLang: 'kn-IN' },
  { code: 'or', label: 'Odia (ଓଡ଼ିଆ)', nativeName: 'ଓଡ଼ିଆ', speechLang: 'or-IN' },
  { code: 'ml', label: 'Malayalam (മലയാളം)', nativeName: 'മലയാളം', speechLang: 'ml-IN' },
  { code: 'pa', label: 'Punjabi (ਪੰਜਾਬੀ)', nativeName: 'ਪੰਜਾਬੀ', speechLang: 'pa-IN' },
  { code: 'as', label: 'Assamese (অসমীয়া)', nativeName: 'অসমীয়া', speechLang: 'as-IN' },
];
