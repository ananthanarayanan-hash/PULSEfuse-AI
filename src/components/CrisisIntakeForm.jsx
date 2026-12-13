import { useRef } from 'react';
import {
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

function formatDuration(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function CrisisIntakeForm({
  panelClass,
  preferredLanguage,
  onPreferredLanguageChange,
  text,
  onTextChange,
  locationText,
  onLocationTextChange,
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

      {/* Text Input */}
      <div className="mb-4">
        <label
          htmlFor="crisis-text"
          className="mb-1.5 block text-xs font-medium text-slate-200"
        >
          Situation Description (Native Script, English, or Hinglish/Tanglish)
        </label>
        <textarea
          id="crisis-text"
          rows={4}
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Describe injuries, water level, fire/sparking, or trapped people..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-rose-500"
        />
      </div>

      {/* Location & GPS Bar */}
      <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
        <label
          htmlFor="location-text"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-200"
        >
          <MapPin className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
          Landmark / Address & GPS
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="location-text"
            type="text"
            value={locationText}
            onChange={(e) => onLocationTextChange(e.target.value)}
            placeholder="Nearest landmark, highway km, ward, or pincode"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-rose-500"
          />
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
        {gpsLink && (
          <div
            role="status"
            aria-live="polite"
            className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-2.5 py-1.5 text-xs text-emerald-300"
          >
            <a
              href={gpsLink}
              target="_blank"
              rel="noreferrer"
              className="truncate underline hover:text-emerald-200"
            >
              GPS Locked: {gpsCoords.lat}, {gpsCoords.lng}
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

      {/* Compressed Image Upload & Capped Live Mic */}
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
            <div className="mt-2 space-y-1">
              <audio controls src={audioPreviewUrl} className="h-8 w-full" />
              <p className="truncate text-[11px] text-slate-300">
                {audioName} ({formatBytes(audioBlob.size)} • {audioMimeType})
              </p>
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
