import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runLocalFallbackTriage } from '../src/utils/fallbackTriage.js';

describe('runLocalFallbackTriage', () => {
  it('classifies English critical flood rescue and includes 112 + 1070', () => {
    const result = runLocalFallbackTriage({
      text: 'Water has entered the ground floor up to 4 feet and 6 elderly residents are trapped.',
      locationText: 'Kurla West, Mumbai',
      gpsCoords: { lat: 19.0728, lng: 72.8826 },
    });

    assert.equal(result.category, 'Flood / Disaster');
    assert.equal(result.urgencyLevel, 'CRITICAL');
    assert.equal(result.detectedLanguage, 'English');
    assert.equal(result.analysisLabel, 'Basic Keyword Triage (Offline/Fallback — Not AI)');
    assert.equal(result.engineMode, 'fallback');
    assert.ok(result.serviceKeys.includes('NATIONAL_EMERGENCY'));
    assert.ok(result.serviceKeys.includes('DISASTER_MGMT'));
    assert.equal(result.evidenceCompleteness, '2 of 4 signals provided');
  });

  it('detects Hindi/Hinglish highway accident keywords and preserves verbatim input', () => {
    const hinglish = 'NH-48 par takkar ho gayi hai, ek vyakti behosh hai aur khoon beh raha hai';
    const result = runLocalFallbackTriage({
      text: hinglish,
      locationText: 'Manesar Toll Plaza',
    });

    assert.equal(result.category, 'Road Accident');
    assert.equal(result.urgencyLevel, 'CRITICAL');
    assert.match(result.detectedLanguage, /Hinglish|Hindi/);
    assert.equal(result.originalInputVerbatim, hinglish);
    assert.ok(result.serviceKeys.includes('AMBULANCE'));
    assert.ok(result.serviceKeys.includes('NATIONAL_EMERGENCY'));
    assert.ok(result.regionalActionPlan.length >= 4);
  });

  it('detects Tamil script cyclone & medical emergency with regional steps', () => {
    const result = runLocalFallbackTriage({
      text: 'புயல் காற்றால் மரம் விழுந்து மின் கம்பி அறுந்துள்ளது. ஒருவருக்கு நெஞ்சு வலி உள்ளது.',
      locationText: 'Velachery, Chennai',
    });

    assert.equal(result.detectedLanguage, 'Tamil (தமிழ்)');
    assert.equal(result.urgencyLevel, 'CRITICAL');
    assert.ok(result.regionalActionPlan.length >= 4);
    assert.ok(result.serviceKeys.includes('NATIONAL_EMERGENCY'));
  });

  it('detects Bengali waterlogging and electrical spark keywords', () => {
    const result = runLocalFallbackTriage({
      text: 'প্রবল বৃষ্টির কারণে কোমর সমান জল জমে গেছে এবং ট্রান্সফরমারের কাছে স্পার্কিং হচ্ছে।',
      locationText: 'Salt Lake, Kolkata',
    });

    assert.equal(result.detectedLanguage, 'Bengali (বাংলা)');
    assert.equal(result.category, 'Flood / Disaster');
    assert.equal(result.urgencyLevel, 'CRITICAL');
    assert.ok(result.regionalActionPlan.length >= 4);
  });

  it('explicitly states visual and audio files are not AI-analyzed offline', () => {
    const result = runLocalFallbackTriage({
      text: 'baadh paani',
      hasImage: true,
      hasAudio: true,
    });

    assert.equal(
      result.signalFusion.visualSignal,
      'Visual AI analysis unavailable offline — file preserved locally.'
    );
    assert.equal(
      result.signalFusion.audioSignal,
      'Audio AI analysis unavailable offline — file preserved locally.'
    );
    assert.equal(result.analysisLabel, 'Basic Keyword Triage (Offline/Fallback — Not AI)');
  });
});
