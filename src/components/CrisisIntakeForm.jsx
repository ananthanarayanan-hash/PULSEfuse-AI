import { useEffect, useRef, useState } from 'react';
import {
  Check,
  FileAudio,
  Globe2,
  ImagePlus,
  Loader2,
  MapPin,
  Mic,
  Navigation,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/helplines';
import { DEMO_PRESETS } from '../data/presets';
import { formatBytes } from '../utils/mediaCompression';
import {
  extractActiveLatinWord,
  fetchPhoneticSuggestions,
  isPhoneticLanguageSupported,
} from '../utils/phoneticTransliteration';

function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) return '';
  const rounded = Math.max(0, Math.round(seconds));
  const mins = String(Math.floor(rounded / 60)).padStart(2, '0');
  const secs = String(rounded % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function CrisisIntakeForm({
  panelClass,
  isOnline,
  preferredLanguage,
  onPreferredLanguageChange,
  text,
  onTextChange,
  locationInput,
  onLocationInputChange,
  committedLocationText,
  onCommitLocation,
  gpsCoords,
  gpsLink,
  isLocating,
  onAttachGps,
  onRemoveGps,
  onApplyPreset,
  onClearDraft,
  imageBlob,
  imagePreviewUrl,
  imageName,
  imageStats,
  isCompressingImage,
  onImageChange,
  onRemoveImage,
  audioBlob,
  audioPreviewUrl,
  audioMimeType,
  audioName,
  audioDurationSec,
  onAudioDurationDetected,
  isRecording,
  recordingSeconds,
  recordingBytes,
  onToggleRecording,
  onAudioUpload,
  onRemoveAudio,
  isAnalyzing,
  onSubmit,
}) {
  const imageInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const textareaRef = useRef(null);

  const [phoneticEnabled, setPhoneticEnabled] = useState(true);
  const [caretPos, setCaretPos] = useState(0);
  const [activeWord, setActiveWord] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [dismissedWordKey, setDismissedWordKey] = useState('');

  const phoneticAvailable = isPhoneticLanguageSupported(preferredLanguage);

  useEffect(() => {
    if (!phoneticAvailable || !phoneticEnabled) {
      setActiveWord(null);
      setSuggestions([]);
      return undefined;
    }

    const found = extractActiveLatinWord(text, caretPos);
    if (!found) {
      setActiveWord(null);
      setSuggestions([]);
      return undefined;
    }

    const key = `${found.start}:${found.word}:${preferredLanguage}`;
    if (key === dismissedWordKey) {
      setActiveWord(null);
      setSuggestions([]);
      return undefined;
    }

    setActiveWord(found);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const list = await fetchPhoneticSuggestions(found.word, preferredLanguage, {
        isOnline,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setSuggestions(list);
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, caretPos, preferredLanguage, phoneticAvailable, phoneticEnabled, isOnline, dismissedWordKey]);

  function applyTransliteration(replacement, appendSpace = false) {
    if (!activeWord || !replacement) return;
    const before = text.slice(0, activeWord.start);
    const after = text.slice(activeWord.end);
    const inserted = appendSpace ? `${replacement} ` : replacement;
    const nextText = `${before}${inserted}${after}`;
    const nextCaret = before.length + inserted.length;

    onTextChange(nextText);
    setSuggestions([]);
    setActiveWord(null);
    setCaretPos(nextCaret);

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextCaret, nextCaret);
      }
    });
  }

  function handleTextareaKeyDown(e) {
    if (!phoneticAvailable || !phoneticEnabled || !activeWord || suggestions.length === 0) {
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      applyTransliteration(suggestions[0], true);
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      applyTransliteration(suggestions[0], false);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDismissedWordKey(`${activeWord.start}:${activeWord.word}:${preferredLanguage}`);
      setSuggestions([]);
    }
  }

  function handleLocationKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      onCommitLocation();
    }
  }

  return (
    <form onSubmit={onSubmit} className={panelClass} aria-label="Multimodal Crisis Intake">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Multimodal Crisis Intake</h2>
          <p className="text-xs text-slate-400">
            Text, compressed photo (&le; 2 MB), voice (&le; 45s / 1.5 MB), GPS.
          </p>
        </div>
        <button
          type="button"
          onClick={onClearDraft}
          aria-label="Clear current crisis draft"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-200 transition hover:bg-slate-800"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>

      {/* Language Selector */}
      <div className="mb-4">
        <label
          htmlFor="language-select"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-200"
        >
          <Globe2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Input / Output Language
        </label>
        <select
          id="language-select"
          value={preferredLanguage}
          onChange={(e) => onPreferredLanguageChange(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-500"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.label}>
              {lang.label}
            </option>
          ))}
        </select>
      </div>

      {/* 4 Multilingual Demo Presets */}
      <div className="mb-4">
        <div className="mb-1.5 text-xs font-medium text-slate-300">
          Quick Multilingual Demo Scenarios
        </div>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Multilingual demo scenarios">
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-left text-xs font-medium text-slate-100 transition hover:border-rose-500/60 hover:bg-slate-800"
            >
              {preset.badge}
            </button>
          ))}
        </div>
      </div>

      {/* Text Input + Phonetic Transliteration Suggestions */}
      <div className="mb-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="crisis-text"
            className="text-xs font-medium text-slate-200"
          >
            Situation Description (Native Script, English, or Phonetic)
          </label>
          {phoneticAvailable && (
            <button
              type="button"
              onClick={() => setPhoneticEnabled((prev) => !prev)}
              aria-pressed={phoneticEnabled}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                phoneticEnabled
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Phonetic Typing: {phoneticEnabled ? 'ON' : 'OFF'}
            </button>
          )}
        </div>
        <textarea
          ref={textareaRef}
          id="crisis-text"
          rows={4}
          value={text}
          onChange={(e) => {
            setDismissedWordKey('');
            setCaretPos(e.target.selectionStart ?? e.target.value.length);
            onTextChange(e.target.value);
          }}
          onClick={(e) => setCaretPos(e.currentTarget.selectionStart ?? text.length)}
          onKeyUp={(e) => setCaretPos(e.currentTarget.selectionStart ?? text.length)}
          onKeyDown={handleTextareaKeyDown}
          placeholder={
            phoneticAvailable && phoneticEnabled
              ? `Type phonetically (e.g. "paani", "madad") and press Space/Enter for ${preferredLanguage.split(' ')[0]} script...`
              : 'Describe injuries, water level, fire/sparking, or trapped people...'
          }
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-rose-500"
        />

        {phoneticAvailable && phoneticEnabled && suggestions.length > 0 && activeWord && (
          <div
            role="listbox"
            aria-label="Phonetic transliteration suggestions"
            className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-sky-500/35 bg-slate-950 px-2.5 py-2"
          >
            <span className="text-[11px] font-medium text-slate-400">
              “{activeWord.word}”:
            </span>
            {suggestions.map((item, idx) => (
              <button
                key={`${item}-${idx}`}
                type="button"
                role="option"
                aria-selected={idx === 0}
                onClick={() => applyTransliteration(item, true)}
                className={`rounded-lg border px-2 py-0.5 text-xs font-medium transition ${
                  idx === 0
                    ? 'border-sky-500/60 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30'
                    : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                }`}
              >
                {item}
              </button>
            ))}
            <span className="ml-auto text-[10px] text-slate-400">
              Space/Enter to insert • Esc to keep Latin
            </span>
          </div>
        )}
      </div>

      {/* Location & GPS Bar with Explicit Set Location + Enter Support */}
      <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
        <label
          htmlFor="location-text"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-200"
        >
          <MapPin className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
          Landmark / Coordinates (lat,lng) & GPS
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="location-text"
            type="text"
            value={locationInput}
            onChange={(e) => onLocationInputChange(e.target.value)}
            onKeyDown={handleLocationKeyDown}
            placeholder="Landmark or lat,lng (e.g. 19.0728, 72.8826)"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-rose-500"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCommitLocation}
              aria-label="Set manual location or coordinates"
              className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Set Location
            </button>
            <button
              type="button"
              onClick={onAttachGps}
              disabled={isLocating}
              aria-label="Attach current GPS coordinates"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50"
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Attach GPS
            </button>
          </div>
        </div>

        {(committedLocationText || gpsLink) && (
          <div className="mt-2 space-y-1.5" role="status" aria-live="polite">
            {committedLocationText && (
              <div className="rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-200">
                <span className="font-semibold text-emerald-300">Location Set: </span>
                {committedLocationText}
              </div>
            )}
            {gpsLink && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-2.5 py-1.5 text-xs text-emerald-300">
                <a
                  href={gpsLink}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate underline hover:text-emerald-200"
                >
                  GPS Map Link: {gpsCoords.lat}, {gpsCoords.lng}
                </a>
                <button
                  type="button"
                  onClick={onRemoveGps}
                  className="text-emerald-300 hover:text-white"
                  aria-label="Remove GPS coordinates"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compressed Image Upload & Reliable Audio */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Image Upload */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <ImagePlus className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              Scene Photo
            </span>
            {imageBlob && (
              <button
                type="button"
                onClick={onRemoveImage}
                aria-label="Remove attached scene photo"
                className="text-xs text-rose-400 hover:text-rose-300"
              >
                Remove
              </button>
            )}
          </div>
          <label htmlFor="scene-photo-input" className="sr-only">
            Upload scene photo
          </label>
          <input
            id="scene-photo-input"
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={onImageChange}
            className="hidden"
          />
          {!imageBlob ? (
            <button
              type="button"
              disabled={isCompressingImage}
              onClick={() => imageInputRef.current?.click()}
              className="w-full rounded-lg border border-dashed border-slate-700 bg-slate-900/70 px-3 py-3 text-xs text-slate-300 transition hover:border-amber-500/60 hover:text-white disabled:opacity-50"
            >
              {isCompressingImage
                ? 'Compressing JPEG...'
                : 'Upload Photo (auto <= 1280px, <= 2 MB)'}
            </button>
          ) : (
            <div className="space-y-1.5">
              {imagePreviewUrl && (
                <img
                  src={imagePreviewUrl}
                  alt="Compressed crisis scene preview"
                  className="h-24 w-full rounded-lg border border-slate-700 object-cover"
                />
              )}
              <p className="truncate text-[11px] text-slate-300">
                {imageName || 'scene.jpg'}
              </p>
              <p className="text-[10px] text-emerald-300">{imageStats}</p>
            </div>
          )}
        </div>

        {/* Audio Recorder & Upload */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <FileAudio className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              Voice / Audio
            </span>
            {audioBlob && (
              <button
                type="button"
                onClick={onRemoveAudio}
                aria-label="Remove attached audio recording"
                className="text-xs text-rose-400 hover:text-rose-300"
              >
                Remove
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onToggleRecording}
              aria-label={isRecording ? 'Stop voice recording' : 'Start voice recording'}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                isRecording
                  ? 'animate-pulse bg-rose-600 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatDuration(recordingSeconds)} / 00:45
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                  Record (&le;45s)
                </>
              )}
            </button>

            <label htmlFor="audio-file-input" className="sr-only">
              Upload audio file
            </label>
            <input
              id="audio-file-input"
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={onAudioUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              aria-label="Upload audio clip"
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800"
            >
              Upload
            </button>
          </div>

          <div aria-live="polite">
            {isRecording ? (
              <p className="mt-1.5 text-[11px] text-rose-300">
                Recording... {formatBytes(recordingBytes)} / 1.5 MB max
              </p>
            ) : (
              <p className="mt-1.5 text-[10px] text-slate-400">
                Mic requires HTTPS (or localhost). Max 45s / 1.5 MB.
              </p>
            )}
          </div>

          {audioBlob && audioPreviewUrl && (
            <div className="mt-2 space-y-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="truncate font-semibold text-emerald-200">
                  {audioName || 'audio-clip'}
                </span>
                <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                  {formatBytes(audioBlob.size)}
                  {audioDurationSec !== null && Number.isFinite(audioDurationSec)
                    ? ` • ${formatDuration(audioDurationSec)}`
                    : ''}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">MIME: {audioMimeType}</p>
              <audio
                controls
                src={audioPreviewUrl}
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  if (Number.isFinite(dur) && dur > 0) {
                    onAudioDurationDetected(dur);
                  }
                }}
                className="h-8 w-full"
              />
            </div>
          )}
        </div>
      </div>

      {/* Submit Button & Live Status Announcement */}
      <button
        type="submit"
        disabled={isAnalyzing || isCompressingImage}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-rose-950/50 transition hover:from-rose-500 hover:to-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isAnalyzing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Fusing Signals & Assessing Crisis...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Fuse & Analyze Crisis
          </>
        )}
      </button>

      <div className="sr-only" role="status" aria-live="polite">
        {isAnalyzing
          ? 'Analyzing crisis signals.'
          : isCompressingImage
            ? 'Compressing selected image.'
            : ''}
      </div>
    </form>
  );
}
