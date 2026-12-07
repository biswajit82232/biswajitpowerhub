import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveInventorySubmissionPrice } from '../src/lib/componentPricing.js';

const optIn = {
  componentEnabled: true,
  componentTotals: { complete: true, variants: [{ price: 51000 }, { price: 47000 }] },
  preserveLegacyPrice: true,
  legacyPrice: 0,
};

test('complete scooter and battery prices can opt in without rewriting an existing zero legacy price', () => {
  assert.equal(resolveInventorySubmissionPrice(optIn), 0);
  assert.equal(resolveInventorySubmissionPrice({ ...optIn, legacyPrice: 61500 }), 61500);
  assert.equal(resolveInventorySubmissionPrice({ ...optIn, preserveLegacyPrice: false }), 47000);
  assert.equal(resolveInventorySubmissionPrice({ ...optIn, componentEnabled: false }), 0);
});

test('incomplete component prices and invalid legacy-only entries are still rejected', () => {
  assert.equal(resolveInventorySubmissionPrice({ ...optIn, componentTotals: { ...optIn.componentTotals, complete: false } }), null);
  assert.equal(resolveInventorySubmissionPrice({ ...optIn, componentTotals: { complete: true, variants: [{ price: 0 }] } }), null);
  assert.equal(resolveInventorySubmissionPrice({ enteredPrice: 0 }), null);
  assert.equal(resolveInventorySubmissionPrice({ enteredPrice: 43000 }), 43000);
});
