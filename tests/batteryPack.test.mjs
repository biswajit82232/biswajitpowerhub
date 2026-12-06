import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCapacity,
  parseCapacityParts,
  capacityWh,
  parseBatteryKwhOrNull,
} from '../src/lib/battery.js';
import {
  buildCapacityString,
  estimateChargingTime,
  estimateRangeKm,
  normalizeVariantFields,
  summarizePack,
  validatePack,
} from '../src/lib/batteryPack.js';
import { DEFAULT_REAL_RANGE_FACTOR } from '../src/lib/rangeDefaults.js';

test('parseCapacityParts and formatCapacity round-trip 48V / 24Ah', () => {
  const parts = parseCapacityParts('48V / 24Ah');
  assert.deepEqual(parts, { voltage: 48, ah: 24 });
  assert.equal(formatCapacity(48, 24), '48V / 24Ah');
  assert.equal(buildCapacityString(48, 24), '48V / 24Ah');
});

test('parseCapacityParts accepts middle-dot separators', () => {
  assert.deepEqual(parseCapacityParts('48V · 40Ah'), { voltage: 48, ah: 40 });
});

test('capacityWh and parseBatteryKwhOrNull stay compatible', () => {
  assert.equal(capacityWh(48, 24), 1152);
  assert.equal(parseBatteryKwhOrNull('48V / 24Ah'), 1.152);
  assert.equal(parseBatteryKwhOrNull(''), null);
});

test('estimateRangeKm scales from a reference pack by Wh ratio', () => {
  const reference = {
    batteryCapacity: '48V / 24Ah',
    range: 60,
  };
  const estimated = estimateRangeKm({
    voltage: 48,
    ah: 40,
    chemistryId: 'lithium-pro',
    referencePack: reference,
  });
  // 40/24 * 60 = 100
  assert.equal(estimated, 100);
});

test('estimateRangeKm falls back to chemistry Wh/km hint', () => {
  // lithium-pro whPerKm = 14; 48*40=1920 Wh → 137 km
  const estimated = estimateRangeKm({
    voltage: 48,
    ah: 40,
    chemistryId: 'lithium-pro',
  });
  assert.equal(estimated, Math.round(1920 / 14));
});

test('estimateChargingTime returns a human range string', () => {
  assert.equal(estimateChargingTime(24), '4–5 hrs');
  assert.match(estimateChargingTime(40), /\d+–\d+ hrs/);
});

test('normalizeVariantFields syncs capacity from V+Ah', () => {
  const normalized = normalizeVariantFields({
    name: 'Standard',
    voltage: 48,
    ah: 24,
    batteryType: 'Standard battery',
  });
  assert.equal(normalized.batteryCapacity, '48V / 24Ah');
  assert.equal(normalized.chemistryId, 'lead-acid');
});

test('summarizePack reports Wh, real range, and rough ₹/charge', () => {
  const summary = summarizePack(
    {
      batteryCapacity: '48V / 24Ah',
      range: 60,
    },
    { electricityRate: 7 },
  );
  assert.equal(summary.wh, 1152);
  assert.equal(summary.kwh, 1.15);
  assert.equal(summary.realRange, Math.round(60 * DEFAULT_REAL_RANGE_FACTOR));
  assert.ok(summary.costPerCharge > 0);
  assert.match(summary.label, /kWh/);
  assert.match(summary.label, /₹/);
});

test('validatePack requires name, price, and capacity', () => {
  assert.equal(validatePack({ name: '', price: 0, voltage: 48, ah: 24 }).ok, false);
  assert.equal(validatePack({ name: 'Standard', price: 39999, voltage: 48, ah: 24 }).ok, true);
});
