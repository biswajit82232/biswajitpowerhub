import assert from 'node:assert/strict';
import test from 'node:test';
import { publishedScooterDescription } from '../src/lib/publishedScooterDescription.js';

test('a published model without a brochure description has useful, neutral crawlable copy', () => {
  for (const description of ['', '  ', null, undefined, '—']) {
    const result = publishedScooterDescription({name:'Blaze X', description});
    assert.match(result, /Blaze X at Biswajit Power Hub, Chunakhali, Berhampore/);
    assert.doesNotMatch(result, /undefined|null|guaranteed|in stock|₹/i);
  }
});
test('keeps existing editorial text and caps long descriptions', () => {
  assert.equal(publishedScooterDescription({name:'Zoom', description:'  Real   showroom copy  '}), 'Real showroom copy');
  assert.equal(publishedScooterDescription({name:'Zoom', description:'x'.repeat(150)}).length, 146);
});
