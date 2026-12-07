import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalizeShowroomAddress, SHOWROOM_PIN } from './businessFacts.js';

test('confirmed showroom PIN overrides legacy persisted value while preserving other address facts', () => {
  const oldSettings = {
    line: 'Chunakhali Bus Stand, Nimtala',
    city: 'Berhampore',
    district: 'Murshidabad',
    state: 'West Bengal',
    pincode: '742149',
    country: 'India',
    mapUrl: 'https://maps.app.goo.gl/2SPHtdi1dhLUHHtb7',
  };
  assert.equal(SHOWROOM_PIN, '742102');
  assert.deepEqual(canonicalizeShowroomAddress(oldSettings), { ...oldSettings, pincode: '742102' });
});
