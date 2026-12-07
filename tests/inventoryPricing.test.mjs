import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createUniversalPack,
  normalizeUniversalPacks,
  setUniversalBatteryState,
} from '../src/lib/universalBatteryPacks.js';
import { getInventoryPricingStatus } from '../src/lib/inventoryPricing.js';
import { getVerifiedStartingPrice, hasVerifiedPackPrices } from '../src/lib/verifiedPricing.js';

const packs = normalizeUniversalPacks([
  createUniversalPack({
    id: 'standard', name: 'Standard', chemistryId: 'lead-acid',
    voltage: 48, ah: 24, defaultPrice: 40000, defaultRange: 60,
  }),
  createUniversalPack({
    id: 'lithium-pro', name: 'Lithium Pro', chemistryId: 'lithium-pro',
    voltage: 48, ah: 40, defaultPrice: 55000, defaultRange: 100,
  }),
]);

test('resolved universal catalog prices verify a live model without stored variants', () => {
  setUniversalBatteryState({
    packs,
    scooterConfig: {
      activa: {
        mode: 'custom',
        packIds: ['standard', 'lithium-pro'],
        overrides: { standard: { price: 38999 }, 'lithium-pro': { price: 57999 } },
      },
    },
  });
  const row = { id: 'activa', price: null, variants: [] };
  const status = getInventoryPricingStatus(row);
  const scooter = { ...row, ...status };

  assert.deepEqual(status, { pricingVerified: true, verifiedVariantPrices: true });
  assert.equal(getVerifiedStartingPrice(scooter), 38999);
  assert.equal(hasVerifiedPackPrices(scooter), true);
});

test('unpriced fallback catalog rows do not become verified', () => {
  setUniversalBatteryState({
    packs: packs.map((pack) => ({ ...pack, defaultPrice: 0 })),
    scooterConfig: {},
  });
  const row = { id: 'activa', price: null, variants: [] };
  const status = getInventoryPricingStatus(row);

  assert.deepEqual(status, { pricingVerified: false, verifiedVariantPrices: false });
  assert.equal(getVerifiedStartingPrice({ ...row, ...status }), null);
});

test('live stored per-model pack prices remain verified when no catalog is configured', () => {
  setUniversalBatteryState({ packs: [], scooterConfig: {} });
  const row = {
    id: 'activa',
    price: null,
    variants: [
      { id: 'std', name: 'Standard', price: 42000 },
      { id: 'pro', name: 'Lithium Pro', price: 58000 },
    ],
  };
  const status = getInventoryPricingStatus(row);

  assert.deepEqual(status, { pricingVerified: true, verifiedVariantPrices: true });
  assert.equal(getVerifiedStartingPrice({ ...row, ...status }), 42000);
});
