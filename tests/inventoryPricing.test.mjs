import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createUniversalPack,
  getUniversalBatteryRevision,
  normalizeUniversalPacks,
  subscribeUniversalBatteryState,
  setUniversalBatteryState,
} from '../src/lib/universalBatteryPacks.js';
import { getInventoryPricingStatus } from '../src/lib/inventoryPricing.js';
import { buildVerifiedOfferRows, formatCatalogFromPrice } from '../src/lib/catalogCopy.js';
import { quoteScooterPrice } from '../src/lib/salePrice.js';
import { SCOOTERS } from '../src/data/scooters.js';
import { getVerifiedStartingPrice, hasVerifiedPackPrices, isPricingVerified } from '../src/lib/verifiedPricing.js';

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

test('inventory-first cold load starts quoting universal prices after battery settings hydrate', () => {
  setUniversalBatteryState({ packs: [], scooterConfig: {} });
  const row = { id: 'activa', price: null, variants: [] };
  const status = getInventoryPricingStatus(row);
  const scooter = { ...row, ...status };

  assert.deepEqual(status, {
    pricingOrigin: 'inventory',
    pricingVerified: false,
    verifiedVariantPrices: false,
  });
  assert.equal(getVerifiedStartingPrice(scooter), null);
  assert.equal(isPricingVerified(scooter), false);

  const previousRevision = getUniversalBatteryRevision();
  let notified = 0;
  const unsubscribe = subscribeUniversalBatteryState(() => { notified += 1; });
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
  unsubscribe();

  // The inventory object and its pre-hydration flags are unchanged. Consumers
  // re-read the resolved catalog and its override at the point of use.
  assert.equal(scooter.verifiedVariantPrices, false);
  assert.equal(getUniversalBatteryRevision(), previousRevision + 1);
  assert.equal(notified, 1);
  assert.equal(getVerifiedStartingPrice(scooter), 38999);
  assert.equal(hasVerifiedPackPrices(scooter), true);
  assert.equal(isPricingVerified(scooter), true);
  assert.equal(formatCatalogFromPrice([scooter]), '₹38,999');

  const sale = {
    kind: 'scooter_sale', active: true, scooterIds: ['activa'],
    discountMode: 'percent', discountPercent: 10, priceTechnique: 'exact',
  };
  const offerPrice = quoteScooterPrice(getVerifiedStartingPrice(scooter), scooter.id, [sale], scooter);
  assert.equal(offerPrice.onSale, true);
  assert.ok(offerPrice.sale < 38999);

  // A demo model with the same id remains unverified despite the hydrated catalog.
  const seedActiva = SCOOTERS.find((model) => model.id === 'activa');
  assert.equal(getVerifiedStartingPrice(seedActiva), null);
});

test('unpriced fallback catalog rows do not become verified', () => {
  setUniversalBatteryState({
    packs: packs.map((pack) => ({ ...pack, defaultPrice: 0 })),
    scooterConfig: {},
  });
  const row = { id: 'activa', price: null, variants: [] };
  const status = getInventoryPricingStatus(row);

  assert.deepEqual(status, {
    pricingOrigin: 'inventory',
    pricingVerified: false,
    verifiedVariantPrices: false,
  });
  assert.equal(getVerifiedStartingPrice({ ...row, ...status }), null);
});

test('offer price rows omit seed fallback prices until live inventory and pack pricing verify', () => {
  const offer = {
    kind: 'scooter_sale', active: true, scooterIds: ['single-light'],
    discountMode: 'percent', discountPercent: 10, priceTechnique: 'exact',
  };
  const seedModel = SCOOTERS.find((model) => model.id === 'single-light');
  setUniversalBatteryState({ packs: [], scooterConfig: {} });
  assert.deepEqual(buildVerifiedOfferRows([seedModel], [offer]), []);

  const row = { id: 'single-light', name: 'Single Light', price: null, variants: [] };
  const scooter = { ...row, ...getInventoryPricingStatus(row) };
  assert.deepEqual(buildVerifiedOfferRows([scooter], [offer]), []);

  setUniversalBatteryState({ packs, scooterConfig: {} });
  const rows = buildVerifiedOfferRows([scooter], [offer]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].scooter, scooter);
  assert.equal(rows[0].quote.list, 40000);
  assert.equal(rows[0].quote.sale, 36000);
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

  assert.deepEqual(status, {
    pricingOrigin: 'inventory',
    pricingVerified: true,
    verifiedVariantPrices: true,
  });
  assert.equal(getVerifiedStartingPrice({ ...row, ...status }), 42000);
});
