import assert from 'node:assert/strict';
import test from 'node:test';
import { isUnverifiedExemptionCopy } from '../src/lib/catalogLicence.js';
import { publishedScooterDescription } from '../src/lib/publishedScooterDescription.js';

test('legacy exemption marketing cannot reach model search snippets', () => {
  for (const description of ['No licence required.', 'No RTO registration.', 'এই মডেলে লাইসেন্স লাগে না।']) {
    assert.equal(isUnverifiedExemptionCopy(description), true);
    assert.match(publishedScooterDescription({ name: 'Demo', description }), /^Explore Demo/);
  }
  const description = 'Check the applicable licence and registration requirements first.';
  assert.equal(isUnverifiedExemptionCopy(description), false);
  assert.equal(publishedScooterDescription({ name: 'Demo', description }), description);
});
