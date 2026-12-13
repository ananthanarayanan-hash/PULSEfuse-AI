import { Activity, Contrast, Flame, PhoneCall, Wifi, WifiOff } from 'lucide-react';

export default function HeaderBar({
  isOnline,
  report,
  highContrast,
  onToggleHighContrast,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 shadow-lg shadow-rose-950/50">
            <Flame className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">
                PULSEfuse AI
              </h1>
              <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                Pan-India Triage
              </span>
            </div>
            <p className="text-xs text-slate-400">
              13+ Indian Languages • Multimodal Fusion • Offline IndexedDB Resilience
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              isOnline
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
          </div>

          {report && (
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                report.engineMode === 'gemini'
                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {report.engineMode === 'gemini'
                  ? 'Gemini Multimodal Analysis'
                  : 'Basic Keyword Triage (Offline/Fallback)'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleHighContrast}
            aria-pressed={highContrast}
            aria-label="Toggle high-contrast accessibility mode"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
              highContrast
                ? 'border-white bg-white text-black'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
            High Contrast
          </button>

          <a
            href="tel:112"
            aria-label="Call 112 National Emergency Response"
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-500"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            Call 112
          </a>
        </div>
      </div>
    </header>
  );
}
