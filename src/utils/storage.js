const PREFS_STORAGE_KEY = 'pulsefuse_prefs_v1';
const DB_NAME = 'pulsefuse_db';
const DB_VERSION = 1;
const DRAFT_STORE = 'draft';
const REPORTS_STORE = 'reports';

const DEFAULT_PREFS = {
  preferredLanguage: 'Auto-Detect',
  highContrast: false,
};

export function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs) {
  try {
    localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({
        preferredLanguage: prefs.preferredLanguage || 'Auto-Detect',
        highContrast: Boolean(prefs.highContrast),
      })
    );
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DRAFT_STORE)) {
        db.createObjectStore(DRAFT_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(REPORTS_STORE)) {
        db.createObjectStore(REPORTS_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function runTx(storeName, mode, operation) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const request = operation(store);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      })
  );
}

export async function loadDraft() {
  try {
    const record = await runTx(DRAFT_STORE, 'readonly', (store) => store.get('current'));
    return record || null;
  } catch {
    return null;
  }
}

export async function saveDraft(draft) {
  try {
    await runTx(DRAFT_STORE, 'readwrite', (store) =>
      store.put({
        id: 'current',
        ...draft,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Graceful no-op if IndexedDB is blocked
  }
}

export async function loadSavedReports() {
  try {
    const all = await runTx(REPORTS_STORE, 'readonly', (store) => store.getAll());
    return (all || []).sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
  } catch {
    return [];
  }
}

export function computeReportFingerprint({
  text = '',
  locationText = '',
  gpsCoords = null,
  imageSize = 0,
  audioSize = 0,
}) {
  const normalizedText = text.trim().toLowerCase().replace(/\s+/g, ' ');
  const normalizedLoc = locationText.trim().toLowerCase().replace(/\s+/g, ' ');
  const gps = gpsCoords?.lat && gpsCoords?.lng ? `${gpsCoords.lat},${gpsCoords.lng}` : '';
  return `${normalizedText}|${normalizedLoc}|${gps}|img:${imageSize}|aud:${audioSize}`;
}

export async function upsertSavedReport(entry) {
  const existing = await loadSavedReports();
  const duplicate = existing.find((item) => item.fingerprint === entry.fingerprint);

  const recordToSave = duplicate
    ? {
        ...entry,
        id: duplicate.id,
        createdAt: entry.createdAt,
      }
    : entry;

  await runTx(REPORTS_STORE, 'readwrite', (store) => store.put(recordToSave));

  // Keep latest 20 entries in IndexedDB
  const refreshed = await loadSavedReports();
  if (refreshed.length > 20) {
    const stale = refreshed.slice(20);
    for (const item of stale) {
      await deleteSavedReport(item.id);
    }
  }

  return loadSavedReports();
}

export async function deleteSavedReport(id) {
  try {
    await runTx(REPORTS_STORE, 'readwrite', (store) => store.delete(id));
  } catch {
    // Ignore
  }
  return loadSavedReports();
}

export async function clearAllLocalData() {
  try {
    localStorage.removeItem(PREFS_STORAGE_KEY);
  } catch {
    // Ignore
  }

  try {
    await runTx(DRAFT_STORE, 'readwrite', (store) => store.clear());
    await runTx(REPORTS_STORE, 'readwrite', (store) => store.clear());
  } catch {
    // Ignore
  }
}
