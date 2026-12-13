export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_AUDIO_BYTES = 1.5 * 1024 * 1024; // 1.5 MB
export const MAX_AUDIO_DURATION_SEC = 45;
export const MAX_COMBINED_PAYLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read media blob.'));
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Image compression failed on this browser.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

export async function compressImageToJpeg(
  file,
  { maxDimension = 1280, initialQuality = 0.7, maxBytes = MAX_IMAGE_BYTES } = {}
) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode selected image.'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable for image compression.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [initialQuality, 0.55, 0.4];
    let finalBlob = null;

    for (const q of qualities) {
      const candidate = await canvasToBlob(canvas, q);
      finalBlob = candidate;
      if (candidate.size <= maxBytes) {
        break;
      }
    }

    if (!finalBlob || finalBlob.size > maxBytes) {
      throw new Error(
        `Compressed image is still ${formatBytes(finalBlob?.size || 0)} (limit is ${formatBytes(maxBytes)}).`
      );
    }

    const dataUrl = await blobToDataUrl(finalBlob);
    return {
      blob: finalBlob,
      dataUrl,
      mimeType: 'image/jpeg',
      width,
      height,
      sizeBytes: finalBlob.size,
      originalBytes: file.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function estimateJsonPayloadBytes(payload) {
  return new TextEncoder().encode(JSON.stringify(payload)).length;
}

const AUDIO_EXT_MIME_MAP = {
  webm: 'audio/webm',
  mp4: 'audio/mp4',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  aac: 'audio/aac',
  flac: 'audio/flac',
};

export function resolveAudioMimeType(file) {
  if (file?.type && file.type.startsWith('audio/')) {
    return file.type;
  }
  const name = String(file?.name || '').toLowerCase();
  const ext = name.includes('.') ? name.split('.').pop() : '';
  return AUDIO_EXT_MIME_MAP[ext] || 'audio/webm';
}

