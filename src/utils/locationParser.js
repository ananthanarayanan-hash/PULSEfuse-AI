export function parseManualLocation(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) {
    return { locationText: '', gpsCoords: null };
  }

  // Match "19.0728, 72.8826" or "19.0728 72.8826"
  const coordMatch = trimmed.match(
    /^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/
  );
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return {
        locationText: trimmed,
        gpsCoords: {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
        },
      };
    }
  }

  return { locationText: trimmed, gpsCoords: null };
}

export function buildMapsLink(gpsCoords) {
  if (!gpsCoords || !Number.isFinite(gpsCoords.lat) || !Number.isFinite(gpsCoords.lng)) {
    return '';
  }
  return `https://maps.google.com/?q=${gpsCoords.lat},${gpsCoords.lng}`;
}

export function buildPrivacySafeSocialPost({ report, locationText = '', gpsCoords = null }) {
  if (!report) return '';

  const scrubSensitive = (str) =>
    String(str || '')
      // Mask Indian/general phone numbers (8+ digits with optional separators)
      .replace(/(?:\+?\d[\d\s-]{7,}\d)/g, '[redacted-number]')
      // Mask email addresses
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
      .trim();

  const mapsLink = buildMapsLink(gpsCoords);
  const locParts = [];
  if (locationText?.trim()) locParts.push(scrubSensitive(locationText));
  if (mapsLink) locParts.push(mapsLink);

  const brief = scrubSensitive(
    report.englishInterpretation || report.incidentTitle || 'Emergency assistance needed.'
  ).slice(0, 180);

  return [
    `[COMMUNITY ALERT - ${report.urgencyLevel || 'HIGH'} | ${report.category || 'Emergency'}]`,
    `${report.incidentTitle || 'Crisis Incident'}`,
    locParts.length > 0 ? `Location: ${locParts.join(' | ')}` : null,
    `Brief: ${brief}${brief.length >= 180 ? '...' : ''}`,
    `Please call 112 (India ERSS) immediately if you can assist or dispatch local help.`,
  ]
    .filter(Boolean)
    .join('\n');
}
