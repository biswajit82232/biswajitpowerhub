import { strict as assert } from 'node:assert';
import test from 'node:test';
import { resolveVerifiedListPrices } from '../src/lib/verifiedPricing.js';

test('no stored base fallback when any eligible pack price is incomplete', () => {
  const model = { price: 62000, variants: [{ price: 45000 }, { price: 0 }] };
  assert.deepEqual(resolveVerifiedListPrices(model), []);
  assert.deepEqual(resolveVerifiedListPrices({ ...model, variants: [{ price: 45000 }, { price: 52000 }] }), [45000, 52000]);
});

test('base-only inventory can quote, but an incomplete component model cannot', () => {
  assert.deepEqual(resolveVerifiedListPrices({ price: 62000, variants: [] }), [62000]);
  assert.deepEqual(resolveVerifiedListPrices({ price: 62000, variants: [], componentPricingMode: true }), []);
  assert.deepEqual(resolveVerifiedListPrices({ price: 62000, variants: [{ price: Infinity }] }), []);
});
