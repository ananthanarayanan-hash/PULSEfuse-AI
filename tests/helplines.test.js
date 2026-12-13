import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HELPLINE_KEYS,
  HELPLINE_LAST_VERIFIED,
  HELPLINE_SOURCE_ATTRIBUTION,
  HELPLINE_STATE_CAVEAT,
  SUPPORTED_LANGUAGES,
  VERIFIED_HELPLINES,
} from '../src/data/helplines.js';

describe('Verified Indian Emergency Directory & Languages', () => {
  it('contains 112 ERSS and all required national emergency numbers', () => {
    assert.equal(VERIFIED_HELPLINES.NATIONAL_EMERGENCY.number, '112');
    assert.equal(VERIFIED_HELPLINES.AMBULANCE.number, '108');
    assert.equal(VERIFIED_HELPLINES.MATERNAL_AMBULANCE.number, '102');
    assert.equal(VERIFIED_HELPLINES.FIRE.number, '101');
    assert.equal(VERIFIED_HELPLINES.POLICE.number, '100');
    assert.equal(VERIFIED_HELPLINES.DISASTER_MGMT.number, '1070');
    assert.equal(VERIFIED_HELPLINES.DISASTER_MGMT.altNumber, '1078');
    assert.equal(VERIFIED_HELPLINES.CHILDLINE.number, '1098');
    assert.equal(VERIFIED_HELPLINES.WOMEN_HELPLINE.number, '1091');
    assert.equal(VERIFIED_HELPLINES.WOMEN_HELPLINE.altNumber, '181');
  });

  it('keeps HELPLINE_KEYS synchronized with VERIFIED_HELPLINES and includes metadata', () => {
    assert.deepEqual(HELPLINE_KEYS, Object.keys(VERIFIED_HELPLINES));
    assert.ok(HELPLINE_LAST_VERIFIED.length > 0);
    assert.ok(HELPLINE_SOURCE_ATTRIBUTION.includes('112.gov.in'));
    assert.ok(HELPLINE_STATE_CAVEAT.includes('108'));
  });

  it('defines all 14 language options with BCP-47 speechLang codes', () => {
    assert.equal(SUPPORTED_LANGUAGES.length, 14);
    for (const lang of SUPPORTED_LANGUAGES) {
      assert.ok(lang.code);
      assert.ok(lang.label);
      assert.ok(lang.nativeName);
      assert.match(lang.speechLang, /^[a-z]{2}-IN$/);
    }
  });
});
