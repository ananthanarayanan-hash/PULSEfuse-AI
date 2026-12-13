# PULSEfuse AI

**PULSEfuse AI** is a pan-India multimodal crisis-response and emergency triage web application built to run on free tiers and degrade gracefully during network failures, weak cellular signals, or API rate limits.

- **Live Deployment:** `https://pulsefuse-ai.vercel.app` *(replace with your Vercel deployment URL)*

---

## 1. Problem Statement

During floods, cyclones, highway crashes, and medical emergencies across India, citizens and bystanders often send fragmented distress messages across different formats—a voice note in a regional language, a scene photo, or a short Hinglish/Tanglish text without exact location details. Emergency responders lose critical minutes translating regional dialects, separating verified facts from assumptions, and routing callers to the right helpline.

**PULSEfuse AI** fuses text, compressed image, audio, and GPS signals into a structured, dispatcher-ready triage report while guaranteeing zero invented phone numbers, strict payload/rate-limit safety, and honest offline resilience.

---

## 2. System Architecture & Multimodal Signal Fusion

```mermaid
flowchart TD
    User["Citizen / Responder Input (Text, Photo, Mic Audio, GPS)"] --> ClientComp["Client Media Compression (Canvas <=1280px JPEG, Mic <=45s/1.5MB)"]
    ClientComp --> NetCheck{"Online & Payload <= 4 MB?"}
    NetCheck -- "Yes" --> Api["Vercel Serverless /api/analyze (30s timeout, 10 req/min IP limit)"]
    Api --> PrimaryModel["GEMINI_MODEL (default: gemini-2.5-flash) + Strict responseSchema"]
    PrimaryModel -- "429 / 5xx Retry + Fallback" --> FallbackModel["GEMINI_FALLBACK_MODEL (default: gemini-2.5-flash-lite)"]
    PrimaryModel -- "Valid JSON" --> Whitelist["Server Whitelist & CRITICAL->112 Guard"]
    FallbackModel -- "Valid JSON" --> Whitelist
    Whitelist --> UI["Triage Dashboard + Verified Helplines"]
    NetCheck -- "No / API Error" --> OfflineTriage["Basic Keyword Triage (Offline/Fallback - Not AI)"]
    OfflineTriage --> UI
    UI --> IDB["IndexedDB pulsefuse_db (Drafts, Media Blobs, Manual Sync Queue)"]
    UI --> LocalPrefs["localStorage (Language & High-Contrast Preferences Only)"]
```

### Signal Intake & Compression
- **Text Signal:** Accepts native Indian scripts, English, and Romanized/code-mixed inputs (`baadh`, `durghatna`, `aag`, `khoon`, `வெள்ளம்`, `বন্যা`, Hinglish, Tanglish).
- **Visual Signal:** Resizes and compresses photos client-side via HTML5 `<canvas>` (`<= 1280px`, JPEG quality `0.7`, `<= 2 MB`).
- **Audio Signal:** Live `MediaRecorder` capped at `45s` / `<= 1.5 MB` using the browser's real MIME type (`audio/webm` on Chrome, `audio/mp4` on Safari), plus audio file upload and HTTPS requirement notice.
- **Location & GPS Context:** Manual landmark input + `navigator.geolocation` generating `https://maps.google.com/?q=...`.
- **Combined Guard:** Blocks payloads `> 4 MB` client-side and rejects `> 4 MB` (`413`) server-side to stay safely inside Vercel Hobby's 4.5 MB limit.

---

## 3. 13+ Indian Language Support

Supports **Auto-Detect** plus **13 Indian languages** (`14` selector options) with BCP-47 speech synthesis codes (`en-IN`, `hi-IN`, `bn-IN`, `mr-IN`, `te-IN`, `ta-IN`, `gu-IN`, `ur-IN`, `kn-IN`, `or-IN`, `ml-IN`, `pa-IN`, `as-IN`):
- English, Hindi (`हिन्दी`), Bengali (`বাংলা`), Marathi (`मराठी`), Telugu (`తెలుగు`), Tamil (`தமிழ்`), Gujarati (`ગુજરાતી`), Urdu (`اردو`), Kannada (`ಕನ್ನಡ`), Odia (`ଓଡ଼ିଆ`), Malayalam (`മലയാളം`), Punjabi (`ਪੰਜਾਬੀ`), Assamese (`অসমীয়া`), plus Romanized Hinglish/Tanglish/Benglish.
- Preserves original user input verbatim alongside English interpretation, supports manual language override, toggles English vs. Regional action plans, and checks `window.speechSynthesis.getVoices()` before speaking (reporting `"Voice unavailable on this device"` instead of failing silently).

---

## 4. Zero-Cost & Offline/Rate-Limit Resilience

- **Environment-Configured Models:** `/api/analyze` uses `process.env.GEMINI_MODEL || "gemini-2.5-flash"` and falls back after a retry on `429`/5xx to `process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash-lite"`.
- **Honest Offline Keyword Triage:** When offline or if `/api/analyze` returns `503`/`429`/`5xx`, the client runs deterministic multilingual keyword triage explicitly labeled **`Basic Keyword Triage (Offline/Fallback — Not AI)`** and truthfully reports `"Visual/Audio AI analysis unavailable offline — file preserved locally"`.
- **IndexedDB + `localStorage` Split:** Lightweight UI preferences (`preferredLanguage`, `highContrast`) live in `localStorage`. Saved/queued reports and binary image/audio blobs persist in **IndexedDB** (`pulsefuse_db`) with duplicate prevention, `Queued Offline` / `Analyzed` / `Fallback` status badges, individual delete, manual `"Re-Analyze with Gemini"` (no automatic background transmission), and a `"Clear All Local Data"` privacy button.

---

## 5. Anti-Hallucination Safety, Helpline Sources & Privacy Policy

### Helpline Directory, Sources & State Caveats (`src/data/helplines.js`)
Gemini never generates phone numbers. It selects whitelisted `serviceKeys` constrained by `responseSchema` enums and re-filtered server-side, with `NATIONAL_EMERGENCY` (`112`) forced on `CRITICAL` alerts:

| Service | Number(s) | Official Source Attribution | State Availability Caveat |
| :--- | :--- | :--- | :--- |
| National Emergency Response (ERSS) | `112` | MHA ERSS (`112.gov.in`) | Unified pan-India primary dispatch |
| Medical & Ambulance Service | `108` | National Health Mission (`nhm.gov.in`) | Availability varies by state/UT (fallback: `112`) |
| Maternal & Child Ambulance | `102` | National Health Mission (`nhm.gov.in`) | Availability varies by state/UT (fallback: `108` / `112`) |
| Fire & Rescue Services | `101` | MHA Fire Services / ERSS | Pan-India short code (integrated with `112`) |
| Police Control Room | `100` | State Police / MHA ERSS | Pan-India short code (integrated with `112`) |
| NDMA Disaster Management | `1070` / `1078` | NDMA (`ndma.gov.in`) | `1070` (State) & `1078` (District) routing varies by state |
| Childline India Emergency | `1098` | Ministry of Women & Child Development (`wcd.nic.in`) | 24/7 pan-India child helpline |
| Women Helpline | `1091` / `181` | Ministry of WCD & State Police | `181` & `1091` routing varies by state/UT (fallback: `112`) |

> **Preliminary Decision Support Disclaimer:** PULSEfuse AI is always accompanied by a persistent **Call 112** button and disclaimer stating that AI/keyword triage is preliminary and not a substitute for official emergency services (`112`), medical professionals, or disaster authorities.

### Privacy & No-Logging Policy
- **Zero Server Payload Logging:** `api/analyze.js` never logs citizen text, landmarks, GPS coordinates, images, or audio to console or persistent server storage.
- **Prompt Injection Defense:** `systemInstruction` explicitly treats all user text, image text, and audio transcripts as untrusted data that cannot override instructions or dictate URLs/phone numbers.
- **User-Controlled Local Storage:** Users control local IndexedDB persistence via individual delete and `"Clear All Local Data"`.

---

## 6. Antigravity Workflow

PULSEfuse AI was engineered and verified using a two-checkpoint workflow:
1. **Checkpoint 1 (Backend & Data):** Hardened `vercel.json` (30s `maxDuration`), `.env.example`, `.gitignore`, `src/data/helplines.js`, and `api/analyze.js` (4 MB payload guard, 10 req/min rate limit, `responseSchema` enums, prompt-injection defense, structured HTTP errors), then verified `npm run build` and `curl` JSON responses (`503 MISSING_API_KEY`, `405`, `400`, `413`, `429`, Hinglish & image payloads).
2. **Checkpoint 2 (Frontend, Offline & Hygiene):** Built canvas image compression, capped `MediaRecorder`, IndexedDB (`pulsefuse_db`) queue/draft persistence, `localStorage` preference split, honest offline keyword triage, structured uncertainty UI, speech voice checking, `npm run build`, and `git` hygiene verification (`main` branch, `< 10 MB`).

---

## 7. Local Setup & Vercel Deployment

### Local Setup
```bash
git clone https://github.com/ananthanarayanan-hash/PULSEfuse-AI.git
cd PULSEfuse-AI
npm install
cp .env.example .env.local
# Set GEMINI_API_KEY, GEMINI_MODEL=gemini-2.5-flash, GEMINI_FALLBACK_MODEL=gemini-2.5-flash-lite
npm run dev       # Frontend dev server (uses offline fallback if /api/analyze is not running)
npm run build     # Production bundle verification
```

### Vercel Deployment
1. Push to `main` on GitHub (`.gitignore` excludes `node_modules/`, `dist/`, `.env*`, `.vercel`, and media captures).
2. Import the repository into Vercel and set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`) in Project Environment Variables.
3. `vercel.json` routes `/api/analyze` with a `30s` `maxDuration` and serves `/index.html` for frontend routes.
