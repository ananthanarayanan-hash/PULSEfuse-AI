import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Contrast,
  FileAudio,
  Flame,
  Globe2,
  ImagePlus,
  Loader2,
  MapPin,
  Mic,
  Navigation,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import TriageReportPanel from './components/TriageReportPanel';
import { SUPPORTED_LANGUAGES, VERIFIED_HELPLINES } from './data/helplines';
import { DEMO_PRESETS } from './data/presets';
import { runLocalFallbackTriage } from './utils/fallbackTriage';
import {
  MAX_AUDIO_BYTES,
  MAX_AUDIO_DURATION_SEC,
  MAX_COMBINED_PAYLOAD_BYTES,
  blobToDataUrl,
  compressImageToJpeg,
  estimateJsonPayloadBytes,
  formatBytes,
} from './utils/mediaCompression';
import {
  clearAllLocalData,
  computeReportFingerprint,
  deleteSavedReport,
  loadDraft,
  loadPreferences,
  loadSavedReports,
  saveDraft,
  savePreferences,
  upsertSavedReport,
} from './utils/storage';

const STATUS_BADGE_MAP = {
  Analyzed: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  Fallback: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  'Queued Offline': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

function formatDuration(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function pickSupportedAudioMimeType() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

export default function App() {
  const initialPrefs = useMemo(() => loadPreferences(), []);

  const [preferredLanguage, setPreferredLanguage] = useState(
    initialPrefs.preferredLanguage
  );
  const [highContrast, setHighContrast] = useState(initialPrefs.highContrast);

  const [text, setText] = useState('');
  const [locationText, setLocationText] = useState('');
  const [gpsCoords, setGpsCoords] = useState(null);

  const [imageBlob, setImageBlob] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [imageMimeType, setImageMimeType] = useState('');
  const [imageName, setImageName] = useState('');
  const [imageStats, setImageStats] = useState('');

  const [audioBlob, setAudioBlob] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState('');
  const [audioMimeType, setAudioMimeType] = useState('');
  const [audioName, setAudioName] = useState('');

  const [isHydrated, setIsHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [isReanalyzingQueue, setIsReanalyzingQueue] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [privacyNotice, setPrivacyNotice] = useState('');

  const [report, setReport] = useState(null);
  const [savedReports, setSavedReports] = useState([]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingBytes, setRecordingBytes] = useState(0);
  const [actionTab, setActionTab] = useState('english');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordTimerRef = useRef(null);
  const imageInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const isHttpsOrLocalhost =
    typeof window === 'undefined' ||
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  // Hydrate draft and saved reports from IndexedDB
  useEffect(() => {
    let active = true;
    (async () => {
      const [draft, reports] = await Promise.all([loadDraft(), loadSavedReports()]);
      if (!active) return;

      if (draft) {
        if (draft.preferredLanguage) setPreferredLanguage(draft.preferredLanguage);
        setText(draft.text || '');
        setLocationText(draft.locationText || '');
        setGpsCoords(draft.gpsCoords || null);
        if (draft.imageBlob) {
          setImageBlob(draft.imageBlob);
          setImageMimeType(draft.imageMimeType || 'image/jpeg');
          setImageName(draft.imageName || 'compressed-scene.jpg');
          setImageStats(draft.imageStats || formatBytes(draft.imageBlob.size));
        }
        if (draft.audioBlob) {
          setAudioBlob(draft.audioBlob);
          setAudioMimeType(draft.audioMimeType || 'audio/webm');
          setAudioName(draft.audioName || 'voice-note');
        }
        if (draft.report) {
          setReport(draft.report);
          setActionTab(draft.report?.regionalActionPlan?.length ? 'regional' : 'english');
        }
      }
      setSavedReports(reports);
      setIsHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Manage object URLs cleanly
  useEffect(() => {
    if (!imageBlob) {
      setImagePreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(imageBlob);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageBlob]);

  useEffect(() => {
    if (!audioBlob) {
      setAudioPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(audioBlob);
    setAudioPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [audioBlob]);

  // Network listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Persist lightweight preferences in localStorage
  useEffect(() => {
    savePreferences({ preferredLanguage, highContrast });
  }, [preferredLanguage, highContrast]);

  // Persist working draft + media blobs in IndexedDB
  useEffect(() => {
    if (!isHydrated) return;
    saveDraft({
      preferredLanguage,
      text,
      locationText,
      gpsCoords,
      imageBlob,
      imageMimeType,
      imageName,
      imageStats,
      audioBlob,
      audioMimeType,
      audioName,
      report,
    });
  }, [
    isHydrated,
    preferredLanguage,
    text,
    locationText,
    gpsCoords,
    imageBlob,
    imageMimeType,
    imageName,
    imageStats,
    audioBlob,
    audioMimeType,
    audioName,
    report,
  ]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const gpsLink =
    gpsCoords?.lat && gpsCoords?.lng
      ? `https://maps.google.com/?q=${gpsCoords.lat},${gpsCoords.lng}`
      : '';

  const pendingSyncCount = savedReports.filter(
    (item) => item.status === 'Queued Offline' || item.status === 'Fallback'
  ).length;

  function applyPreset(preset) {
    setPreferredLanguage(preset.language);
    setText(preset.text);
    setLocationText(preset.locationText);
    setStatusError('');
  }

  function handleAttachGps() {
    if (!navigator.geolocation) {
      setStatusError('Geolocation is not supported by this browser.');
      return;
    }
    setIsLocating(true);
    setStatusError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        });
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        setStatusError(
          err?.message
            ? `GPS unavailable: ${err.message}`
            : 'Unable to fetch GPS location. Enter landmark manually.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingImage(true);
    setStatusError('');

    try {
      const compressed = await compressImageToJpeg(file);
      setImageBlob(compressed.blob);
      setImageMimeType(compressed.mimeType);
      setImageName(file.name);
      setImageStats(
        `${compressed.width}x${compressed.height} • ${formatBytes(compressed.sizeBytes)} (from ${formatBytes(
          compressed.originalBytes
        )})`
      );
    } catch (err) {
      setStatusError(err?.message || 'Failed to compress selected image.');
    } finally {
      setIsCompressingImage(false);
      if (e.target) e.target.value = '';
    }
  }

  async function handleAudioUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_AUDIO_BYTES) {
      setStatusError(
        `Audio clip is ${formatBytes(file.size)}. Maximum allowed audio size is ${formatBytes(
          MAX_AUDIO_BYTES
        )}.`
      );
      return;
    }
    setAudioBlob(file);
    setAudioMimeType(file.type || 'audio/webm');
    setAudioName(file.name);
    setStatusError('');
    if (e.target) e.target.value = '';
  }

  function stopActiveRecording() {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }

  async function toggleRecording() {
    if (isRecording) {
      stopActiveRecording();
      return;
    }

    if (!isHttpsOrLocalhost) {
      setStatusError(
        'Live microphone recording requires a secure HTTPS connection (or localhost). Upload an audio file instead.'
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatusError(
        'Live microphone recording is unavailable in this browser. Upload an audio file instead.'
      );
      return;
    }

    try {
      setStatusError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const selectedMime = pickSupportedAudioMimeType();
      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);

      const chunks = [];
      let totalBytes = 0;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
          totalBytes += event.data.size;
          setRecordingBytes(totalBytes);
          if (totalBytes >= MAX_AUDIO_BYTES) {
            stopActiveRecording();
          }
        }
      };

      recorder.onstop = () => {
        const actualMime = recorder.mimeType || selectedMime || 'audio/webm';
        const blob = new Blob(chunks, { type: actualMime });
        if (blob.size > MAX_AUDIO_BYTES) {
          setStatusError(
            `Recorded audio reached ${formatBytes(blob.size)} (cap ${formatBytes(
              MAX_AUDIO_BYTES
            )}). Trim or re-record shorter clip.`
          );
        } else if (blob.size > 0) {
          const ext = actualMime.includes('mp4')
            ? 'mp4'
            : actualMime.includes('ogg')
              ? 'ogg'
              : 'webm';
          setAudioBlob(blob);
          setAudioMimeType(actualMime);
          setAudioName(`voice-note-${new Date().toLocaleTimeString()}.${ext}`);
        }
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setRecordingSeconds(0);
      setRecordingBytes(0);
      setIsRecording(true);

      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          const next = prev + 1;
          if (next >= MAX_AUDIO_DURATION_SEC) {
            stopActiveRecording();
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      setStatusError(
        err?.message
          ? `Microphone access denied: ${err.message}`
          : 'Could not access microphone.'
      );
    }
  }

  async function buildApiPayload({
    txt,
    imgBlob,
    imgMime,
    audBlob,
    audMime,
    lang,
    locText,
    coords,
  }) {
    const [imageBase64, audioBase64] = await Promise.all([
      imgBlob ? blobToDataUrl(imgBlob) : Promise.resolve(''),
      audBlob ? blobToDataUrl(audBlob) : Promise.resolve(''),
    ]);

    return {
      text: txt,
      imageBase64,
      imageMimeType: imgMime || imgBlob?.type || 'image/jpeg',
      audioBase64,
      audioMimeType: audMime || audBlob?.type || 'audio/webm',
      preferredLanguage: lang,
      locationText: locText,
      gpsCoords: coords,
    };
  }

  async function runAnalysisRequest({
    txt,
    imgBlob,
    imgMime,
    audBlob,
    audMime,
    lang,
    locText,
    coords,
  }) {
    if (!isOnline) {
      return {
        result: runLocalFallbackTriage({
          text: txt,
          hasImage: Boolean(imgBlob),
          hasAudio: Boolean(audBlob),
          preferredLanguage: lang,
          locationText: locText,
          gpsCoords: coords,
          failureReason: 'Device offline',
        }),
        status: 'Queued Offline',
      };
    }

    const payload = await buildApiPayload({
      txt,
      imgBlob,
      imgMime,
      audBlob,
      audMime,
      lang,
      locText,
      coords,
    });

    const payloadBytes = estimateJsonPayloadBytes(payload);
    if (payloadBytes > MAX_COMBINED_PAYLOAD_BYTES) {
      throw new Error(
        `Combined payload is ${formatBytes(
          payloadBytes
        )}, exceeding the 4 MB limit. Remove or shorten media before sending.`
      );
    }

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Server error (${response.status})`);
      }
      return {
        result: {
          ...data,
          analysisLabel: 'Gemini Multimodal Analysis',
        },
        status: 'Analyzed',
      };
    } catch (err) {
      return {
        result: runLocalFallbackTriage({
          text: txt,
          hasImage: Boolean(imgBlob),
          hasAudio: Boolean(audBlob),
          preferredLanguage: lang,
          locationText: locText,
          gpsCoords: coords,
          failureReason: err?.message || 'API unreachable or rate-limited',
        }),
        status: 'Fallback',
      };
    }
  }

  async function handleAnalyze(e) {
    e?.preventDefault();
    if (!text.trim() && !imageBlob && !audioBlob) {
      setStatusError('Enter a crisis description, attach a photo, or record/upload audio.');
      return;
    }

    setStatusError('');
    setPrivacyNotice('');
    setIsAnalyzing(true);
    stopSpeech();

    try {
      const { result, status } = await runAnalysisRequest({
        txt: text,
        imgBlob: imageBlob,
        imgMime: imageMimeType,
        audBlob: audioBlob,
        audMime: audioMimeType,
        lang: preferredLanguage,
        locText: locationText,
        coords: gpsCoords,
      });

      const enriched = {
        ...result,
        analyzedAt: new Date().toISOString(),
        locationText,
        gpsCoords,
      };

      setReport(enriched);
      setActionTab(enriched.regionalActionPlan?.length ? 'regional' : 'english');

      const fingerprint = computeReportFingerprint({
        text,
        locationText,
        gpsCoords,
        imageSize: imageBlob?.size || 0,
        audioSize: audioBlob?.size || 0,
      });

      const updatedList = await upsertSavedReport({
        id: `rep-${Date.now()}`,
        fingerprint,
        createdAt: enriched.analyzedAt,
        status,
        payloadMeta: {
          text,
          locationText,
          gpsCoords,
          preferredLanguage,
          imageName,
          imageMimeType,
          imageStats,
          audioName,
          audioMimeType,
        },
        imageBlob,
        audioBlob,
        report: enriched,
      });

      setSavedReports(updatedList);
    } catch (err) {
      setStatusError(err?.message || 'Unable to analyze payload.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleReanalyzeQueued() {
    if (!isOnline || pendingSyncCount === 0) return;
    setIsReanalyzingQueue(true);
    setStatusError('');

    try {
      for (const item of savedReports) {
        if (item.status === 'Analyzed') continue;

        const { result, status } = await runAnalysisRequest({
          txt: item.payloadMeta?.text || '',
          imgBlob: item.imageBlob || null,
          imgMime: item.payloadMeta?.imageMimeType || '',
          audBlob: item.audioBlob || null,
          audMime: item.payloadMeta?.audioMimeType || '',
          lang: item.payloadMeta?.preferredLanguage || 'Auto-Detect',
          locText: item.payloadMeta?.locationText || '',
          coords: item.payloadMeta?.gpsCoords || null,
        });

        const nextReport = {
          ...result,
          analyzedAt: new Date().toISOString(),
          locationText: item.payloadMeta?.locationText || '',
          gpsCoords: item.payloadMeta?.gpsCoords || null,
        };

        await upsertSavedReport({
          ...item,
          status,
          report: nextReport,
        });

        if (report?.analyzedAt === item.report?.analyzedAt) {
          setReport(nextReport);
        }
      }

      const refreshed = await loadSavedReports();
      setSavedReports(refreshed);
    } catch (err) {
      setStatusError(err?.message || 'Re-analysis interrupted.');
    } finally {
      setIsReanalyzingQueue(false);
    }
  }

  function loadSavedEntry(entry) {
    setPreferredLanguage(entry.payloadMeta?.preferredLanguage || 'Auto-Detect');
    setText(entry.payloadMeta?.text || '');
    setLocationText(entry.payloadMeta?.locationText || '');
    setGpsCoords(entry.payloadMeta?.gpsCoords || null);
    setImageBlob(entry.imageBlob || null);
    setImageMimeType(entry.payloadMeta?.imageMimeType || '');
    setImageName(entry.payloadMeta?.imageName || '');
    setImageStats(entry.payloadMeta?.imageStats || '');
    setAudioBlob(entry.audioBlob || null);
    setAudioMimeType(entry.payloadMeta?.audioMimeType || '');
    setAudioName(entry.payloadMeta?.audioName || '');
    setReport(entry.report);
    setActionTab(entry.report?.regionalActionPlan?.length ? 'regional' : 'english');
    setSpeechNotice('');
  }

  async function handleDeleteSaved(e, id) {
    e.stopPropagation();
    const updated = await deleteSavedReport(id);
    setSavedReports(updated);
  }

  async function handleClearAllData() {
    stopSpeech();
    await clearAllLocalData();
    setPreferredLanguage('Auto-Detect');
    setHighContrast(false);
    clearDraft();
    setReport(null);
    setSavedReports([]);
    setPrivacyNotice('All locally stored drafts, media blobs, and saved reports were erased.');
  }

  function clearDraft() {
    setText('');
    setLocationText('');
    setGpsCoords(null);
    setImageBlob(null);
    setImageMimeType('');
    setImageName('');
    setImageStats('');
    setAudioBlob(null);
    setAudioMimeType('');
    setAudioName('');
    setStatusError('');
  }

  function stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  function handleLanguageOverride(newLang) {
    setPreferredLanguage(newLang);
    if (!report) return;
    if (newLang === 'English') {
      setActionTab('english');
    } else if (report.regionalActionPlan?.length > 0) {
      setActionTab('regional');
    }
  }

  function handleReadAloud() {
    if (!report) return;
    setSpeechNotice('');

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNotice('Voice unavailable on this device (Speech Synthesis unsupported).');
      return;
    }

    if (isSpeaking) {
      stopSpeech();
      return;
    }

    const useRegional =
      actionTab === 'regional' && report.regionalActionPlan?.length > 0;
    const stepsToRead = useRegional ? report.regionalActionPlan : report.actionPlan;
    const speechText = `${report.incidentTitle}. Urgency ${report.urgencyLevel}. ${stepsToRead
      .map((step, i) => `Step ${i + 1}: ${step}`)
      .join('. ')}`;

    const matchedLang = SUPPORTED_LANGUAGES.find(
      (l) =>
        l.label === report.detectedLanguage ||
        l.label === preferredLanguage ||
        report.detectedLanguage?.includes(l.label.split(' ')[0])
    );
    const targetLang = useRegional && matchedLang ? matchedLang.speechLang : 'en-IN';
    const langPrefix = targetLang.split('-')[0].toLowerCase();

    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find(
      (v) =>
        v.lang.toLowerCase() === targetLang.toLowerCase() ||
        v.lang.toLowerCase().startsWith(`${langPrefix}-`) ||
        v.lang.toLowerCase() === langPrefix
    );

    if (voices.length > 0 && !matchingVoice) {
      setSpeechNotice(
        `Voice unavailable on this device for ${targetLang}. Install system TTS pack or read the written steps.`
      );
      return;
    }

    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = targetLang;
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeechNotice('Voice unavailable on this device.');
    };

    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function buildFullDispatchText() {
    if (!report) return '';
    const helplines = (report.serviceKeys || ['NATIONAL_EMERGENCY'])
      .map((key) => VERIFIED_HELPLINES[key])
      .filter(Boolean)
      .map((h) => `- ${h.name}: ${h.number}${h.altNumber ? ` / ${h.altNumber}` : ''}`);

    const locLine = [
      report.locationText || locationText
        ? `Landmark: ${report.locationText || locationText}`
        : null,
      report.gpsCoords?.lat && report.gpsCoords?.lng
        ? `GPS: https://maps.google.com/?q=${report.gpsCoords.lat},${report.gpsCoords.lng}`
        : null,
    ]
      .filter(Boolean)
      .join(' | ');

    return [
      `PULSEfuse AI — CRISIS DISPATCH REPORT`,
      `Title: ${report.incidentTitle}`,
      `Urgency: ${report.urgencyLevel} | Category: ${report.category}`,
      `Detected Language: ${report.detectedLanguage} | Confidence: ${report.confidenceScore}% (${report.assessmentConfidence || 'MODERATE'})`,
      `Completeness: ${report.evidenceCompleteness || 'N/A'}`,
      `Engine: ${
        report.analysisLabel ||
        (report.engineMode === 'gemini'
          ? 'Gemini Multimodal Analysis'
          : 'Basic Keyword Triage (Offline/Fallback — Not AI)')
      }`,
      locLine ? `Location: ${locLine}` : null,
      ``,
      `SUMMARY:`,
      report.dispatchSummary,
      ``,
      `CONFIRMED FACTS:`,
      ...(report.confirmedObservations || []).map((o) => `* ${o}`),
      ``,
      `IMMEDIATE ACTION PLAN:`,
      ...(report.actionPlan || []).map((a, idx) => `${idx + 1}. ${a}`),
      ``,
      `VERIFIED HELPLINES:`,
      ...helplines,
    ]
      .filter((line) => line !== null)
      .join('\n');
  }

  async function handleCopyReport() {
    const content = buildFullDispatchText();
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusError('Clipboard permission denied. Use Download .txt instead.');
    }
  }

  function handleDownloadTxt() {
    const content = buildFullDispatchText();
    if (!content) return;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pulsefuse-dispatch-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const fullDispatchText = buildFullDispatchText();
  const rootBg = highContrast ? 'bg-black text-white' : 'bg-slate-950 text-slate-100';
  const panelClass = highContrast
    ? 'rounded-2xl border-2 border-slate-400 bg-black p-5 shadow-xl'
    : 'rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-xl';

  return (
    <div className={`min-h-screen ${rootBg}`}>
      {/* Sticky Emergency Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 shadow-lg shadow-rose-950/50">
              <Flame className="h-5 w-5 text-white" />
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
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                isOnline
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
            </div>

            {report && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  report.engineMode === 'gemini'
                    ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                <span>
                  {report.engineMode === 'gemini'
                    ? 'Gemini Multimodal Analysis'
                    : 'Basic Keyword Triage (Offline/Fallback)'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setHighContrast((prev) => !prev)}
              aria-pressed={highContrast}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                highContrast
                  ? 'border-white bg-white text-black'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Contrast className="h-3.5 w-3.5" />
              High Contrast
            </button>

            <a
              href="tel:112"
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-500"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Call 112
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {/* Permanent Preliminary Safety Disclaimer */}
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-100">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>
            <strong>Emergency Disclaimer:</strong> AI assessments and offline keyword triage are preliminary support tools only and are <strong>not a substitute</strong> for official emergency services (<strong>112</strong>), qualified medical professionals, or disaster management authorities.
          </p>
        </div>

        {statusError && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-amber-500/45 bg-amber-950/45 px-4 py-3 text-sm text-amber-100">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{statusError}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusError('')}
              className="rounded p-0.5 text-amber-200 hover:bg-amber-900/50"
              aria-label="Dismiss alert"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {privacyNotice && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200">
            <span>{privacyNotice}</span>
            <button
              type="button"
              onClick={() => setPrivacyNotice('')}
              className="text-emerald-300 hover:text-white"
              aria-label="Dismiss privacy notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: MULTIMODAL SMART INPUT */}
          <section className="space-y-5 lg:col-span-5">
            <form onSubmit={handleAnalyze} className={panelClass}>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Multimodal Crisis Intake
                  </h2>
                  <p className="text-xs text-slate-400">
                    Text, compressed photo (&le; 2 MB), voice (&le; 45s / 1.5 MB), GPS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearDraft}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-200 transition hover:bg-slate-800"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>

              {/* Language Selector */}
              <div className="mb-4">
                <label
                  htmlFor="language-select"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-200"
                >
                  <Globe2 className="h-3.5 w-3.5 text-sky-400" />
                  Input / Output Language
                </label>
                <select
                  id="language-select"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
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
                <div className="grid grid-cols-2 gap-2">
                  {DEMO_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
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
                  onChange={(e) => setText(e.target.value)}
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
                  <MapPin className="h-3.5 w-3.5 text-rose-400" />
                  Landmark / Address & GPS
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="location-text"
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="Nearest landmark, highway km, ward, or pincode"
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-rose-500"
                  />
                  <button
                    type="button"
                    onClick={handleAttachGps}
                    disabled={isLocating}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50"
                  >
                    {isLocating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Navigation className="h-3.5 w-3.5" />
                    )}
                    Attach GPS
                  </button>
                </div>
                {gpsLink && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-2.5 py-1.5 text-xs text-emerald-300">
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
                      onClick={() => setGpsCoords(null)}
                      className="text-emerald-300 hover:text-white"
                      aria-label="Remove GPS coordinates"
                    >
                      <X className="h-3.5 w-3.5" />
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
                      <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
                      Scene Photo
                    </span>
                    {imageBlob && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageBlob(null);
                          setImageMimeType('');
                          setImageName('');
                          setImageStats('');
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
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
                      <FileAudio className="h-3.5 w-3.5 text-emerald-400" />
                      Voice / Audio
                    </span>
                    {audioBlob && (
                      <button
                        type="button"
                        onClick={() => {
                          setAudioBlob(null);
                          setAudioMimeType('');
                          setAudioName('');
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={toggleRecording}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                        isRecording
                          ? 'animate-pulse bg-rose-600 text-white'
                          : 'border border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                      }`}
                    >
                      {isRecording ? (
                        <>
                          <Square className="h-3.5 w-3.5" />
                          {formatDuration(recordingSeconds)} / 00:45
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-rose-400" />
                          Record (&le;45s)
                        </>
                      )}
                    </button>

                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/*"
                      onChange={handleAudioUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800"
                    >
                      Upload
                    </button>
                  </div>

                  {isRecording ? (
                    <p className="mt-1.5 text-[11px] text-rose-300">
                      Recording... {formatBytes(recordingBytes)} / 1.5 MB max
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[10px] text-slate-400">
                      Mic requires HTTPS (or localhost). Max 45s / 1.5 MB.
                    </p>
                  )}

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

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isAnalyzing || isCompressingImage}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-rose-950/50 transition hover:from-rose-500 hover:to-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Fusing Signals & Assessing Crisis...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Fuse & Analyze Crisis
                  </>
                )}
              </button>
            </form>

            {/* IndexedDB Saved / Queued Reports */}
            <div className={panelClass}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Saved / Queued Reports ({savedReports.length})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Stored locally in IndexedDB (`pulsefuse_db`).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {pendingSyncCount > 0 && (
                    <button
                      type="button"
                      onClick={handleReanalyzeQueued}
                      disabled={!isOnline || isReanalyzingQueue}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isReanalyzingQueue ? 'animate-spin' : ''}`}
                      />
                      Re-Analyze with Gemini ({pendingSyncCount})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleClearAllData}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All Local Data
                  </button>
                </div>
              </div>

              {savedReports.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-800 py-4 text-center text-xs text-slate-400">
                  Analyzed and offline-queued reports appear here automatically (no background auto-upload).
                </p>
              ) : (
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {savedReports.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 transition hover:border-slate-700"
                    >
                      <button
                        type="button"
                        onClick={() => loadSavedEntry(entry)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-xs font-semibold text-slate-100">
                          {entry.report?.incidentTitle || 'Saved Crisis Draft'}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {entry.report?.category} •{' '}
                          {new Date(entry.createdAt).toLocaleTimeString()}
                        </div>
                      </button>

                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          STATUS_BADGE_MAP[entry.status] || STATUS_BADGE_MAP.Fallback
                        }`}
                      >
                        {entry.status}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteSaved(e, entry.id)}
                        aria-label="Delete saved report"
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* RIGHT COLUMN: STRUCTURED TRIAGE & ACTION OUTPUT */}
          <section className="lg:col-span-7">
            <TriageReportPanel
              report={report}
              highContrast={highContrast}
              preferredLanguage={preferredLanguage}
              onLanguageOverride={handleLanguageOverride}
              actionTab={actionTab}
              setActionTab={setActionTab}
              isSpeaking={isSpeaking}
              speechNotice={speechNotice}
              onReadAloud={handleReadAloud}
              fullDispatchText={fullDispatchText}
              copied={copied}
              onCopyReport={handleCopyReport}
              onDownloadTxt={handleDownloadTxt}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
