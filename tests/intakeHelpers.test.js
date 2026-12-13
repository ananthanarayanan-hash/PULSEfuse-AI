import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMapsLink,
  buildPrivacySafeSocialPost,
  parseManualLocation,
} from '../src/utils/locationParser.js';
import { resolveAudioMimeType } from '../src/utils/mediaCompression.js';
import {
  extractActiveLatinWord,
  getLocalPhoneticSuggestions,
  isPhoneticLanguageSupported,
} from '../src/utils/phoneticTransliteration.js';

describe('phoneticTransliteration helpers', () => {
  it('supports all 12 Indian regional languages and excludes English/Auto-Detect', () => {
    assert.equal(isPhoneticLanguageSupported('Hindi (हिन्दी)'), true);
    assert.equal(isPhoneticLanguageSupported('Tamil (தமிழ்)'), true);
    assert.equal(isPhoneticLanguageSupported('Bengali (বাংলা)'), true);
    assert.equal(isPhoneticLanguageSupported('English'), false);
    assert.equal(isPhoneticLanguageSupported('Auto-Detect'), false);
  });

  it('generates offline phonetic suggestions in native script', () => {
    const hindi = getLocalPhoneticSuggestions('paani', 'Hindi (हिन्दी)');
    assert.ok(hindi.includes('पानी'));

    const tamil = getLocalPhoneticSuggestions('vellam', 'Tamil (தமிழ்)');
    assert.ok(tamil.includes('வெள்ளம்'));

    const bengali = getLocalPhoneticSuggestions('agun', 'Bengali (বাংলা)');
    assert.ok(bengali.includes('আগুন'));
  });

  it('extracts active Latin word before caret', () => {
    const sample = 'घर में paani भर गया';
    const start = sample.indexOf('paani');
    const end = start + 'paani'.length;
    const active = extractActiveLatinWord(sample, end);
    assert.deepEqual(active, { word: 'paani', start, end });
  });
});

describe('locationParser & privacy-safe social post helpers', () => {
  it('parses manual lat,lng coordinates and builds Google Maps link', () => {
    const parsed = parseManualLocation('19.0728, 72.8826');
    assert.equal(parsed.locationText, '19.0728, 72.8826');
    assert.deepEqual(parsed.gpsCoords, { lat: 19.0728, lng: 72.8826 });
    assert.equal(buildMapsLink(parsed.gpsCoords), 'https://maps.google.com/?q=19.0728,72.8826');
  });

  it('keeps landmark text without invalid gpsCoords', () => {
    const parsed = parseManualLocation('Kurla West, near LBS Marg flyover');
    assert.equal(parsed.locationText, 'Kurla West, near LBS Marg flyover');
    assert.equal(parsed.gpsCoords, null);
  });

  it('scrubs phone numbers and emails in Copy Social Post and reminds to call 112', () => {
    const post = buildPrivacySafeSocialPost({
      report: {
        urgencyLevel: 'CRITICAL',
        category: 'Flood / Disaster',
        incidentTitle: 'Terrace Rescue Needed',
        englishInterpretation:
          'Call +91 9876543210 or email help@example.com; 6 residents trapped in 4ft water.',
      },
      locationText: 'Kurla West, Mumbai',
      gpsCoords: { lat: 19.0728, lng: 72.8826 },
    });

    assert.doesNotMatch(post, /9876543210/);
    assert.doesNotMatch(post, /help@example\.com/);
    assert.match(post, /https:\/\/maps\.google\.com\/\?q=19\.0728,72\.8826/);
    assert.match(post, /112/);
  });
});

describe('resolveAudioMimeType', () => {
  it('falls back to file extension when browser omits file.type', () => {
    assert.equal(resolveAudioMimeType({ name: 'clip.m4a', type: '' }), 'audio/mp4');
    assert.equal(resolveAudioMimeType({ name: 'voice.mp3', type: '' }), 'audio/mpeg');
    assert.equal(resolveAudioMimeType({ name: 'note.webm', type: 'audio/webm' }), 'audio/webm');
  });
});
