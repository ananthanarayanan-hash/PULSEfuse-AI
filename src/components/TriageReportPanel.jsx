import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Globe2,
  MessageSquare,
  PhoneCall,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  HELPLINE_LAST_VERIFIED,
  HELPLINE_SOURCE_ATTRIBUTION,
  HELPLINE_STATE_CAVEAT,
  SUPPORTED_LANGUAGES,
  VERIFIED_HELPLINES,
} from '../data/helplines';

const URGENCY_STYLES = {
  CRITICAL: {
    banner: 'border-rose-500/55 bg-rose-950/60 text-rose-100',
    badge: 'bg-rose-500 text-white',
    dot: 'bg-rose-300',
  },
  HIGH: {
    banner: 'border-amber-500/55 bg-amber-950/50 text-amber-100',
    badge: 'bg-amber-500 text-slate-950',
    dot: 'bg-amber-300',
  },
  MODERATE: {
    banner: 'border-emerald-500/55 bg-emerald-950/50 text-emerald-100',
    badge: 'bg-emerald-500 text-slate-950',
    dot: 'bg-emerald-300',
  },
};

const CONFIDENCE_BADGE = {
  HIGH: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  MODERATE: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  LOW: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  NOT_APPLICABLE: 'border-slate-600 bg-slate-800 text-slate-300',
};

export default function TriageReportPanel({
  report,
  highContrast,
  preferredLanguage,
  onLanguageOverride,
  actionTab,
  setActionTab,
  isSpeaking,
  speechNotice,
  onReadAloud,
  fullDispatchText,
  copied,
  socialCopied,
  onCopyReport,
  onCopySocialPost,
  onDownloadTxt,
}) {
  if (!report) {
    return (
      <div
        className={`flex min-h-[540px] flex-col items-center justify-center rounded-2xl border border-dashed p-8 text-center ${
          highContrast
            ? 'border-slate-500 bg-black text-white'
            : 'border-slate-800 bg-slate-900/40 text-slate-100'
        }`}
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/10">
          <ShieldAlert className="h-7 w-7 text-rose-400" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-white">
          Ready for Multimodal Crisis Triage
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-300">
          Select a demo scenario or submit text, compressed scene photo, voice recording, and GPS. PULSEfuse AI separates confirmed evidence from inferences and surfaces verified Indian helplines.
        </p>
        <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-3 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-slate-700 bg-slate-950/90 p-3">
            <div className="text-xs font-semibold text-rose-300">Zero Invented Numbers</div>
            <p className="mt-1 text-[11px] text-slate-300">
              All helplines come strictly from verified government records.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-950/90 p-3">
            <div className="text-xs font-semibold text-sky-300">13+ Indian Languages</div>
            <p className="mt-1 text-[11px] text-slate-300">
              Supports native scripts, phonetic typing, Hinglish & speech output.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-950/90 p-3">
            <div className="text-xs font-semibold text-emerald-300">IndexedDB Offline Queue</div>
            <p className="mt-1 text-[11px] text-slate-300">
              Saves text and media locally for manual re-analysis when online.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const urgencyTheme = URGENCY_STYLES[report.urgencyLevel] || URGENCY_STYLES.HIGH;
  const isGemini = report.engineMode === 'gemini';
  const analysisLabel =
    report.analysisLabel ||
    (isGemini
      ? 'Gemini Multimodal Analysis'
      : 'Basic Keyword Triage (Offline/Fallback — Not AI)');

  const cardClass = highContrast
    ? 'rounded-2xl border-2 border-slate-400 bg-black p-5 text-white'
    : 'rounded-2xl border border-slate-800 bg-slate-900/75 p-5';

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullDispatchText)}`;
  const smsUrl = `sms:?body=${encodeURIComponent(fullDispatchText.slice(0, 1000))}`;

  return (
    <div className="space-y-5">
      {/* Engine Source Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
          isGemini
            ? 'border-sky-500/40 bg-sky-950/40 text-sky-200'
            : 'border-amber-500/45 bg-amber-950/45 text-amber-200'
        }`}
      >
        <span>
          Engine: {analysisLabel}
          {isGemini && report.modelUsed ? ` (${report.modelUsed})` : ''}
        </span>
        {!isGemini && report.fallbackReason && (
          <span className="font-normal text-amber-300">
            Reason: {report.fallbackReason}
          </span>
        )}
      </div>

      {/* Urgency Banner */}
      <div className={`rounded-2xl border p-5 shadow-lg ${urgencyTheme.banner}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${urgencyTheme.badge}`}
              >
                <span className={`h-2 w-2 rounded-full ${urgencyTheme.dot}`} />
                {report.urgencyLevel}
              </span>
              <span className="rounded-full border border-white/20 bg-black/30 px-2.5 py-0.5 text-xs font-medium">
                {report.category}
              </span>
              <span className="rounded-full border border-white/20 bg-black/30 px-2.5 py-0.5 text-xs font-medium">
                {report.detectedLanguage}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">{report.incidentTitle}</h2>
          </div>

          <div className="rounded-xl border border-white/20 bg-black/35 px-3.5 py-2 text-right">
            <div className="text-[11px] uppercase tracking-wider text-slate-300">
              Score
            </div>
            <div className="text-xl font-bold text-white">
              {report.confidenceScore}%
            </div>
          </div>
        </div>
      </div>

      {/* Structured Uncertainty & Verbatim Preservation */}
      <div className={cardClass}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
            Uncertainty, Completeness & Language Interpretation
          </h3>
          <div className="flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <label htmlFor="override-lang" className="sr-only">
              Language Override
            </label>
            <select
              id="override-lang"
              value={preferredLanguage}
              onChange={(e) => onLanguageOverride(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200 outline-none focus:border-sky-500"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.label}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-2 text-xs">
          <span
            className={`rounded-full border px-2.5 py-1 font-semibold ${
              CONFIDENCE_BADGE[report.assessmentConfidence] || CONFIDENCE_BADGE.MODERATE
            }`}
          >
            Assessment Confidence: {report.assessmentConfidence || 'MODERATE'}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 font-semibold ${
              CONFIDENCE_BADGE[report.translationConfidence] || CONFIDENCE_BADGE.MODERATE
            }`}
          >
            Translation Confidence: {report.translationConfidence || 'MODERATE'}
          </span>
          <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 font-semibold text-sky-200">
            Evidence: {report.evidenceCompleteness || '1 of 4 signals provided'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Original User Input (Verbatim)
            </div>
            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
              {report.originalInputVerbatim || 'No text input submitted.'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
              English Interpretation
            </div>
            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
              {report.englishInterpretation || 'Interpretation unavailable.'}
            </p>
          </div>
        </div>
      </div>

      {/* Signal Fusion Card */}
      <div className={cardClass}>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-200">
          Multimodal Signal Fusion
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-xs font-semibold text-sky-400">Text Signal</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {report.signalFusion?.textSignal}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-xs font-semibold text-amber-400">Visual Signal</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {report.signalFusion?.visualSignal}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="text-xs font-semibold text-emerald-400">Audio Signal</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {report.signalFusion?.audioSignal}
            </p>
          </div>
        </div>
        {report.signalFusion?.missingInfoAlert && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-950/45 px-3.5 py-2.5 text-xs text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <div>
              <span className="font-semibold">Missing Dispatch Info: </span>
              {report.signalFusion.missingInfoAlert}
            </div>
          </div>
        )}
      </div>

      {/* Confirmed Facts vs AI Risk Assessment */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          className={`rounded-2xl border p-4 ${
            highContrast
              ? 'border-2 border-emerald-400 bg-black'
              : 'border-emerald-500/30 bg-slate-900/75'
          }`}
        >
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Confirmed Observations
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-100">
            {(report.confirmedObservations || []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            highContrast
              ? 'border-2 border-amber-400 bg-black'
              : 'border-amber-500/30 bg-slate-900/75'
          }`}
        >
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-amber-300">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            AI Risk Assessment (Unverified)
          </h3>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-100">
            {(report.aiInferences || []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-300">
            Preliminary assessment only; confirm all risks directly with callers or responders.
          </p>
        </div>
      </div>

      {/* 3 Verification Questions */}
      <div className={cardClass}>
        <h3 className="mb-2.5 text-sm font-semibold text-white">
          3 Critical Follow-Up Verification Questions
        </h3>
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(report.verificationQuestions || []).slice(0, 3).map((q, idx) => (
            <li
              key={idx}
              className="rounded-xl border border-slate-800 bg-slate-950/85 p-3 text-xs text-slate-100"
            >
              <span className="mb-1 block font-bold text-sky-400">
                Question {idx + 1}
              </span>
              {q}
            </li>
          ))}
        </ol>
      </div>

      {/* Immediate Step-by-Step Action Plan + Read Aloud */}
      <div className={cardClass}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">
            Immediate Step-by-Step Action Plan
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {report.regionalActionPlan?.length > 0 && (
              <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setActionTab('english')}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    actionTab === 'english'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setActionTab('regional')}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    actionTab === 'regional'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Regional
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onReadAloud}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                isSpeaking
                  ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                  : 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
              }`}
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop Audio
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Read Aloud
                </>
              )}
            </button>
          </div>
        </div>

        {speechNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs text-amber-200"
          >
            {speechNotice}
          </div>
        )}

        <ol className="space-y-2.5">
          {(actionTab === 'regional' && report.regionalActionPlan?.length > 0
            ? report.regionalActionPlan
            : report.actionPlan || []
          ).map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/25 text-xs font-bold text-rose-300">
                {idx + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Verified Indian Emergency Resources */}
      <div className={cardClass}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Verified Indian Emergency Resources
          </h3>
          <span className="text-[11px] text-slate-400">
            Last verified: {HELPLINE_LAST_VERIFIED}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(report.serviceKeys || ['NATIONAL_EMERGENCY']).map((key) => {
            const service = VERIFIED_HELPLINES[key];
            if (!service) return null;
            return (
              <div
                key={key}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/85 p-3.5"
              >
                <div>
                  <div className="text-sm font-semibold text-white">
                    {service.name}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300">{service.desc}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {service.stateCaveat}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${service.number}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
                  >
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    Call {service.number}
                  </a>
                  {service.altNumber && (
                    <a
                      href={`tel:${service.altNumber}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                    >
                      <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                      Alt {service.altNumber}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-[11px] leading-relaxed text-slate-400">
          <div>
            <strong className="text-slate-300">Sources:</strong> {HELPLINE_SOURCE_ATTRIBUTION}
          </div>
          <div className="mt-1">
            <strong className="text-slate-300">State Availability Caveat:</strong> {HELPLINE_STATE_CAVEAT}
          </div>
        </div>
      </div>

      {/* Shareable Dispatch Report + Share / Community Help */}
      <div className={cardClass}>
        <h3 className="mb-2.5 text-sm font-semibold text-white">
          Shareable Dispatch Report
        </h3>
        <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-200">
          {fullDispatchText}
        </pre>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCopyReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
          >
            <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            {copied ? 'Copied!' : 'Copy Report'}
          </button>

          <button
            type="button"
            onClick={onDownloadTxt}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .txt
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            WhatsApp
          </a>

          <a
            href={smsUrl}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            SMS
          </a>
        </div>

        {/* Share / Community Help */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/85 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
              <Share2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Share / Community Help
            </div>
            <button
              type="button"
              onClick={onCopySocialPost}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
            >
              <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
              {socialCopied ? 'Social Post Copied!' : 'Copy Social Post'}
            </button>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-200/90">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            <span>
              Social media is <strong>not a substitute for calling 112</strong> and does not guarantee real-time emergency dispatch. Copy Social Post strips raw phone numbers and emails before sharing.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
