import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { getModelDetailFacts, knownDetailText, modelDetailCapacity, positiveDetailNumber } from '../src/lib/modelDetailFacts.js';

test('the details page shows only confirmed positive figures, no substitute values', () => {
  for (const value of [0, '0', undefined, '', '—', 'Infinity', Infinity, -4, '0x20', true, []]) {
    assert.equal(positiveDetailNumber(value), null);
  }
  assert.equal(positiveDetailNumber(' 25 '), 25);
  assert.equal(positiveDetailNumber(40.5), 40.5);
  for (const value of [null, '—', 'N/A', 'Unknown', 'TBD', 'Not specified']) assert.equal(knownDetailText(value), null);
  assert.equal(knownDetailText('  Manufacturer: 2 years '), 'Manufacturer: 2 years');
});

test('state the recorded amp-hours only and never derive energy or voltage', () => {
  assert.equal(modelDetailCapacity({ batteryCapacity: '460V / 24Ah' }), 24);
  assert.equal(modelDetailCapacity({ batteryCapacity: '48V · 40 Ah' }), 40);
  assert.equal(modelDetailCapacity({ voltage: 48 }), null);
  assert.equal(modelDetailCapacity({ batteryCapacity: '48V 24Ah / 40Ah' }), null);
  assert.equal(modelDetailCapacity({ batteryCapacity: '48V -24Ah' }), null);
  assert.equal(modelDetailCapacity({ ah: '42', batteryCapacity: '—' }), 42);
});

test('a selected pack does not borrow range, capacity or warranty from the cheapest/default pack', () => {
  const scooter = { range: 62, topSpeed: 25, batteryCapacity: '48V / 40Ah', batteryWarranty: '6 months', warranty: '1 year' };
  assert.deepEqual(getModelDetailFacts(scooter, { selectedVariant: { range: 0, batteryCapacity: '', batteryWarranty: '—' } }), { range: null, topSpeed: 25, capacity: null, selectedBatteryWarranty: null });
  assert.deepEqual(getModelDetailFacts(scooter, { selectedVariant: { range: 72, ah: 40, batteryWarranty: '2 years' } }), { range: 72, topSpeed: 25, capacity: 40, selectedBatteryWarranty: '2 years' });
  assert.deepEqual(getModelDetailFacts(scooter, { invalidVariantSelection: true }), { range: null, topSpeed: 25, capacity: null, selectedBatteryWarranty: null });
});

test('keep raw selected price for EMI before specs and omit blanket warranty from the model fallback', async () => {
  const model = await readFile(new URL('../src/pages/public/ScooterDetails.jsx', import.meta.url), 'utf8');
  const entry = '<EMICalculator price={display.price}';
  assert.ok(model.includes(entry) && model.indexOf(entry) < model.indexOf('aria-labelledby="model-specs-title"'));
  assert.doesNotMatch(model, /pdp\.(charging|motor|weight|load|warranty)['"]/);
  const prerender = await readFile(new URL('../scripts/fallback-prerender.mjs', import.meta.url), 'utf8');
  const snippets = prerender.slice(prerender.indexOf('const MODEL_H2S'), prerender.indexOf('function sectionsHtml'));
  assert.doesNotMatch(snippets, /motor|controller|warranty|\bcharging\b/i);
});
