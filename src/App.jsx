import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import CrisisIntakeForm from './components/CrisisIntakeForm';
import HeaderBar from './components/HeaderBar';
import TriageReportPanel from './components/TriageReportPanel';
import { SUPPORTED_LANGUAGES, VERIFIED_HELPLINES } from './data/helplines';
import { runLocalFallbackTriage } from './utils/fallbackTriage';
import {
  buildMapsLink,
  buildPrivacySafeSocialPost,
  parseManualLocation,
} from './utils/locationParser';
import {
  MAX_AUDIO_BYTES,
  MAX_AUDIO_DURATION_SEC,
  MAX_COMBINED_PAYLOAD_BYTES,
  blobToDataUrl,
  compressImageToJpeg,
  estimateJsonPayloadBytes,
  formatBytes,
  resolveAudioMimeType,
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
  const [locationInput, setLocationInput] = useState('');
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
  const [audioDurationSec, setAudioDurationSec] = useState(null);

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
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const [report, setReport] = useState(null);
  const [savedReports, setSavedReports] = useState([]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingBytes, setRecordingBytes] = useState(0);
  const [actionTab, setActionTab] = useState('english');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const [socialCopied, setSocialCopied] = useState(false);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordTimerRef = useRef(null);
  const recordingSecRef = useRef(0);

  const isHttpsOrLocalhost =
    typeof window === 'undefined' ||
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  useEffect(() => {
    let active = true;
    (async () => {
      const [draft, reports] = await Promise.all([loadDraft(), loadSavedReports()]);
      if (!active) return;

      if (draft) {
        if (draft.preferredLanguage) setPreferredLanguage(draft.preferredLanguage);
        setText(draft.text || '');
        setLocationInput(draft.locationText || '');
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
          setAudioDurationSec(
            typeof draft.audioDurationSec === 'number' ? draft.audioDurationSec : null
          );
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

  useEffect(() => {
    savePreferences({ preferredLanguage, highContrast });
  }, [preferredLanguage, highContrast]);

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
      audioDurationSec,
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
    audioDurationSec,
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

  const gpsLink = buildMapsLink(gpsCoords);

  const pendingSyncCount = savedReports.filter(
    (item) => item.status === 'Queued Offline' || item.status === 'Fallback'
  ).length;

  function syncLocationToActiveReport(nextLocText, nextCoords) {
    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        locationText: nextLocText,
        gpsCoords: nextCoords,
      };
    });
  }

  function handleCommitLocation() {
    const parsed = parseManualLocation(locationInput);
    const nextCoords = parsed.gpsCoords || gpsCoords;
    setLocationText(parsed.locationText);
    if (parsed.gpsCoords) {
      setGpsCoords(parsed.gpsCoords);
    }
    syncLocationToActiveReport(parsed.locationText, nextCoords);
    setStatusError('');
    setLiveAnnouncement(
      parsed.gpsCoords
        ? `Coordinates set: ${parsed.gpsCoords.lat}, ${parsed.gpsCoords.lng}`
        : parsed.locationText
          ? `Location set: ${parsed.locationText}`
          : 'Manual location cleared.'
    );
  }

  function applyPreset(preset) {
    setPreferredLanguage(preset.language);
    setText(preset.text);
    setLocationInput(preset.locationText);
    setLocationText(preset.locationText);
    setStatusError('');
    setLiveAnnouncement(`Loaded demo preset: ${preset.badge}`);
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
        const coords = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };
        setGpsCoords(coords);
        syncLocationToActiveReport(locationText || locationInput.trim(), coords);
        setIsLocating(false);
        setLiveAnnouncement(`GPS coordinates attached: ${coords.lat}, ${coords.lng}`);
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
      setLiveAnnouncement(`Scene photo compressed to ${formatBytes(compressed.sizeBytes)}.`);
    } catch (err) {
      setStatusError(err?.message || 'Failed to compress selected image.');
    } finally {
      setIsCompressingImage(false);
      if (e.target) e.target.value = '';
    }
  }

  function handleAudioUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size === 0) {
      setStatusError('Selected audio file is empty (0 bytes). Choose a valid audio clip.');
      if (e.target) e.target.value = '';
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setStatusError(
        `Audio clip "${file.name}" is ${formatBytes(file.size)}, exceeding the ${formatBytes(
          MAX_AUDIO_BYTES
        )} limit.`
      );
      if (e.target) e.target.value = '';
      return;
    }
    const resolvedMime = resolveAudioMimeType(file);
    setAudioBlob(file);
    setAudioMimeType(resolvedMime);
    setAudioName(file.name);
    setAudioDurationSec(null);
    setStatusError('');
    setLiveAnnouncement(`Audio file attached: ${file.name}`);
    if (e.target) e.target.value = '';
  }

  function stopActiveRecording() {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        if (typeof mediaRecorderRef.current.requestData === 'function') {
          mediaRecorderRef.current.requestData();
        }
      } catch {
        // Ignore if recorder doesn't support requestData before stop
      }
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
        if (blob.size === 0) {
          setStatusError('No audio data captured. Hold the microphone active for at least 1 second.');
        } else if (blob.size > MAX_AUDIO_BYTES) {
          setStatusError(
            `Recorded audio reached ${formatBytes(blob.size)} (cap ${formatBytes(
              MAX_AUDIO_BYTES
            )}). Please record a shorter clip.`
          );
        } else {
          const ext = actualMime.includes('mp4')
            ? 'mp4'
            : actualMime.includes('ogg')
              ? 'ogg'
              : 'webm';
          setAudioBlob(blob);
          setAudioMimeType(actualMime);
          setAudioName(`voice-note-${new Date().toLocaleTimeString()}.${ext}`);
          setAudioDurationSec(Math.max(1, recordingSecRef.current));
          setLiveAnnouncement('Voice recording saved locally.');
        }
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      };

      mediaRecorderRef.current = recorder;
      recorder.start(500);
      recordingSecRef.current = 0;
      setRecordingSeconds(0);
      setRecordingBytes(0);
      setIsRecording(true);

      recordTimerRef.current = setInterval(() => {
        recordingSecRef.current += 1;
        setRecordingSeconds(recordingSecRef.current);
        if (recordingSecRef.current >= MAX_AUDIO_DURATION_SEC) {
          stopActiveRecording();
        }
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

    // Commit any typed manual location/coordinates seamlessly on submit too
    const parsedLoc = parseManualLocation(locationInput);
    const activeLocText = parsedLoc.locationText || locationText;
    const activeGps = parsedLoc.gpsCoords || gpsCoords;
    if (parsedLoc.locationText !== locationText) setLocationText(parsedLoc.locationText);
    if (parsedLoc.gpsCoords) setGpsCoords(parsedLoc.gpsCoords);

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
        locText: activeLocText,
        coords: activeGps,
      });

      const enriched = {
        ...result,
        analyzedAt: new Date().toISOString(),
        locationText: activeLocText,
        gpsCoords: activeGps,
      };

      setReport(enriched);
      setActionTab(enriched.regionalActionPlan?.length ? 'regional' : 'english');
      setLiveAnnouncement(
        `Triage ready: ${enriched.urgencyLevel} ${enriched.category} via ${
          enriched.engineMode === 'gemini' ? 'Gemini Multimodal Analysis' : 'Offline Fallback'
        }.`
      );

      const fingerprint = computeReportFingerprint({
        text,
        locationText: activeLocText,
        gpsCoords: activeGps,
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
          locationText: activeLocText,
          gpsCoords: activeGps,
          preferredLanguage,
          imageName,
          imageMimeType,
          imageStats,
          audioName,
          audioMimeType,
          audioDurationSec,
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
      setLiveAnnouncement('Queued reports re-analyzed.');
    } catch (err) {
      setStatusError(err?.message || 'Re-analysis interrupted.');
    } finally {
      setIsReanalyzingQueue(false);
    }
  }

  function loadSavedEntry(entry) {
    setPreferredLanguage(entry.payloadMeta?.preferredLanguage || 'Auto-Detect');
    setText(entry.payloadMeta?.text || '');
    setLocationInput(entry.payloadMeta?.locationText || '');
    setLocationText(entry.payloadMeta?.locationText || '');
    setGpsCoords(entry.payloadMeta?.gpsCoords || null);
    setImageBlob(entry.imageBlob || null);
    setImageMimeType(entry.payloadMeta?.imageMimeType || '');
    setImageName(entry.payloadMeta?.imageName || '');
    setImageStats(entry.payloadMeta?.imageStats || '');
    setAudioBlob(entry.audioBlob || null);
    setAudioMimeType(entry.payloadMeta?.audioMimeType || '');
    setAudioName(entry.payloadMeta?.audioName || '');
    setAudioDurationSec(
      typeof entry.payloadMeta?.audioDurationSec === 'number'
        ? entry.payloadMeta.audioDurationSec
        : null
    );
    setReport(entry.report);
    setActionTab(entry.report?.regionalActionPlan?.length ? 'regional' : 'english');
    setSpeechNotice('');
    setLiveAnnouncement(`Loaded saved report: ${entry.report?.incidentTitle || 'Crisis Draft'}`);
  }

  async function handleDeleteSaved(e, id) {
    e.stopPropagation();
    const updated = await deleteSavedReport(id);
    setSavedReports(updated);
    setLiveAnnouncement('Saved report deleted.');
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
    setLocationInput('');
    setLocationText('');
    setGpsCoords(null);
    setImageBlob(null);
    setImageMimeType('');
    setImageName('');
    setImageStats('');
    setAudioBlob(null);
    setAudioMimeType('');
    setAudioName('');
    setAudioDurationSec(null);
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

    const activeLoc = report.locationText || locationText;
    const activeCoords = report.gpsCoords || gpsCoords;
    const mapsUrl = buildMapsLink(activeCoords);

    const locLine = [
      activeLoc ? `Landmark: ${activeLoc}` : null,
      mapsUrl ? `GPS: ${mapsUrl}` : null,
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
      setLiveAnnouncement('Dispatch report copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusError('Clipboard permission denied. Use Download .txt instead.');
    }
  }

  async function handleCopySocialPost() {
    if (!report) return;
    const post = buildPrivacySafeSocialPost({
      report,
      locationText: report.locationText || locationText,
      gpsCoords: report.gpsCoords || gpsCoords,
    });
    try {
      await navigator.clipboard.writeText(post);
      setSocialCopied(true);
      setLiveAnnouncement('Privacy-safe social post copied to clipboard.');
      setTimeout(() => setSocialCopied(false), 2000);
    } catch {
      setStatusError('Clipboard permission denied.');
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
    setLiveAnnouncement('Dispatch report downloaded.');
  }

  const fullDispatchText = buildFullDispatchText();
  const rootBg = highContrast ? 'bg-black text-white' : 'bg-slate-950 text-slate-100';
  const panelClass = highContrast
    ? 'rounded-2xl border-2 border-slate-400 bg-black p-5 shadow-xl'
    : 'rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-xl';

  return (
    <div className={`min-h-screen ${rootBg}`}>
      <HeaderBar
        isOnline={isOnline}
        report={report}
        highContrast={highContrast}
        onToggleHighContrast={() => setHighContrast((prev) => !prev)}
      />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        <div className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </div>

        {/* Permanent Preliminary Safety Disclaimer */}
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-100">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <p>
            <strong>Emergency Disclaimer:</strong> AI assessments and offline keyword triage are preliminary support tools only and are <strong>not a substitute</strong> for official emergency services (<strong>112</strong>), qualified medical professionals, or disaster management authorities.
          </p>
        </div>

        {statusError && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-amber-500/45 bg-amber-950/45 px-4 py-3 text-sm text-amber-100"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>{statusError}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusError('')}
              className="rounded p-0.5 text-amber-200 hover:bg-amber-900/50"
              aria-label="Dismiss alert"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {privacyNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200"
          >
            <span>{privacyNotice}</span>
            <button
              type="button"
              onClick={() => setPrivacyNotice('')}
              className="text-emerald-300 hover:text-white"
              aria-label="Dismiss privacy notice"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: MULTIMODAL SMART INPUT + SAVED QUEUE */}
          <section className="space-y-5 lg:col-span-5" aria-label="Crisis Intake & Local Queue">
            <CrisisIntakeForm
              panelClass={panelClass}
              isOnline={isOnline}
              preferredLanguage={preferredLanguage}
              onPreferredLanguageChange={setPreferredLanguage}
              text={text}
              onTextChange={setText}
              locationInput={locationInput}
              onLocationInputChange={setLocationInput}
              committedLocationText={locationText}
              onCommitLocation={handleCommitLocation}
              gpsCoords={gpsCoords}
              gpsLink={gpsLink}
              isLocating={isLocating}
              onAttachGps={handleAttachGps}
              onRemoveGps={() => {
                setGpsCoords(null);
                syncLocationToActiveReport(locationText, null);
              }}
              onApplyPreset={applyPreset}
              onClearDraft={clearDraft}
              imageBlob={imageBlob}
              imagePreviewUrl={imagePreviewUrl}
              imageName={imageName}
              imageStats={imageStats}
              isCompressingImage={isCompressingImage}
              onImageChange={handleImageChange}
              onRemoveImage={() => {
                setImageBlob(null);
                setImageMimeType('');
                setImageName('');
                setImageStats('');
              }}
              audioBlob={audioBlob}
              audioPreviewUrl={audioPreviewUrl}
              audioMimeType={audioMimeType}
              audioName={audioName}
              audioDurationSec={audioDurationSec}
              onAudioDurationDetected={(dur) => setAudioDurationSec(dur)}
              isRecording={isRecording}
              recordingSeconds={recordingSeconds}
              recordingBytes={recordingBytes}
              onToggleRecording={toggleRecording}
              onAudioUpload={handleAudioUpload}
              onRemoveAudio={() => {
                setAudioBlob(null);
                setAudioMimeType('');
                setAudioName('');
                setAudioDurationSec(null);
              }}
              isAnalyzing={isAnalyzing}
              onSubmit={handleAnalyze}
            />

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
                      aria-label={`Re-analyze ${pendingSyncCount} queued reports with Gemini`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isReanalyzingQueue ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      Re-Analyze with Gemini ({pendingSyncCount})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleClearAllData}
                    aria-label="Clear all local data from browser storage"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
                        aria-label={`Load saved report ${entry.report?.incidentTitle || 'Crisis Draft'}`}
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
                        aria-label={`Delete saved report ${entry.report?.incidentTitle || 'Crisis Draft'}`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* RIGHT COLUMN: STRUCTURED TRIAGE & ACTION OUTPUT */}
          <section className="lg:col-span-7" aria-label="Triage Output and Emergency Actions">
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
              socialCopied={socialCopied}
              onCopyReport={handleCopyReport}
              onCopySocialPost={handleCopySocialPost}
              onDownloadTxt={handleDownloadTxt}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
