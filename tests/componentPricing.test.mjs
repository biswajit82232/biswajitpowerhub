import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assembleComponentPrice,
  buildBatteryPriceImpact,
  getComponentTotals,
  getCheapestVariant,
  normalizeComponentPricing,
  validateComponentPackPrices,
} from '../src/lib/componentPricing.js';
import {
  getScooterVariants,
  getStartingPrice,
  getVariantById,
} from '../src/lib/scooterVariants.js';
import { getVerifiedStartingPrice } from '../src/lib/verifiedPricing.js';
import { setUniversalBatteryState } from '../src/lib/universalBatteryPacks.js';
import { quotePrice } from '../src/lib/salePrice.js';
import { filterCurrentOffers } from '../src/lib/offerValidity.js';

const packs = [
  { id: 'std', name: 'Standard', enabled: true, appliesToAll: true, defaultPrice: 41000, defaultRange: 45, batteryCapacity: '48V / 24Ah' },
  { id: 'pro', name: 'Lithium Pro', enabled: true, appliesToAll: false, scooterIds: ['city'], defaultPrice: 52000, defaultRange: 65, batteryCapacity: '48V / 40Ah' },
  { id: 'disabled', name: 'Disabled', enabled: false, appliesToAll: true, defaultPrice: 45000 },
];

test('legacy totals and per-model overrides stay unchanged without explicit v2 opt-in', () => {
  const pricing = normalizeComponentPricing({ version: 1, packPrices: { std: 5000 }, models: {} });
  setUniversalBatteryState({ packs, scooterConfig: { city: { mode: 'inherit', overrides: { std: { price: 39999 } } } }, componentPricing: pricing });
  const variants = getScooterVariants({ id: 'city', price: 44444, variants: [] });
  assert.equal(variants.find((variant) => variant.id === 'std').price, 39999);
  assert.equal(getStartingPrice({ id: 'city', price: 44444, variants: [] }), 39999);
});

test('opted-in model composes base plus battery-only price once and uses the cheapest complete pack as From', () => {
  const pricing = { version: 1, packPrices: { std: 7000, pro: 11999 }, models: { city: { mode: 'components', basePrice: 33000 } } };
  setUniversalBatteryState({ packs, scooterConfig: {}, componentPricing: pricing });
  const scooter = { id: 'city', price: 41000, variants: [], pricingOrigin: 'inventory' };
  const variants = getScooterVariants(scooter);
  assert.deepEqual(variants.map((variant) => variant.price), [40000, 44999]);
  assert.equal(getStartingPrice(scooter), 40000);
  assert.equal(getVerifiedStartingPrice(scooter), 40000);
  assert.equal(getVariantById(scooter, 'pro').price, 44999);
  assert.equal(variants[0].batteryOnlyPrice, undefined, 'battery component input is not exposed in public variant projections');
});

test('missing component input blocks every public total instead of falling back to a legacy all-in price', () => {
  const pricing = { version: 1, packPrices: { std: 7000 }, models: { city: { mode: 'components', basePrice: 33000 } } };
  setUniversalBatteryState({ packs, scooterConfig: {}, componentPricing: pricing });
  const scooter = { id: 'city', price: 41000, variants: [], pricingOrigin: 'inventory' };
  const result = getComponentTotals({ modelId: 'city', packs, pricing });
  assert.equal(result.complete, false);
  assert.ok(result.variants.every((variant) => variant.price === 0));
  assert.equal(getStartingPrice(scooter), 0);
  assert.equal(getVerifiedStartingPrice(scooter), null);
});

test('component model with no surviving compatible pack cannot fall back to stored legacy price', () => {
  setUniversalBatteryState({
    packs: [],
    scooterConfig: {},
    componentPricing: { version: 1, packPrices: {}, models: { city: { mode: 'components', basePrice: 33000 } } },
  });
  const scooter = { id: 'city', price: 41000, variants: [], pricingOrigin: 'inventory' };
  assert.equal(getVerifiedStartingPrice(scooter), null);
  assert.equal(getStartingPrice(scooter), 0);
});

test('cold load hides unhydrated legacy totals, then resolves opted-in bundle after settings arrive', () => {
  const scooter = { id: 'city', price: 41000, variants: [{ id: 'std', price: 41000 }], pricingOrigin: 'inventory' };
  setUniversalBatteryState({ packs: [], scooterConfig: {}, componentPricing: {}, hydrated: false });
  assert.equal(getVerifiedStartingPrice(scooter), null);
  setUniversalBatteryState({
    packs,
    scooterConfig: {},
    componentPricing: { version: 1, packPrices: { std: 7000, pro: 11999 }, models: { city: { mode: 'components', basePrice: 33000 } } },
    hydrated: true,
  });
  assert.equal(getVerifiedStartingPrice(scooter), 40000);
});

test('custom compatibility and disabled packs are respected in component mode', () => {
  const pricing = { version: 1, packPrices: { std: 6000, pro: 8000, disabled: 1000 }, models: { city: { mode: 'components', basePrice: 30000 } } };
  const totals = getComponentTotals({
    modelId: 'city',
    packs,
    scooterConfig: { city: { mode: 'custom', packIds: ['pro', 'disabled'] } },
    pricing,
  });
  assert.equal(totals.complete, true);
  assert.deepEqual(totals.variants.map((variant) => [variant.id, variant.price]), [['pro', 38000]]);
});

test('component totals preserve per-model range overrides without applying legacy price overrides', () => {
  const pricing = { version: 1, packPrices: { std: 6000, pro: 8000 }, models: { city: { mode: 'components', basePrice: 30000 } } };
  const totals = getComponentTotals({
    modelId: 'city',
    packs,
    scooterConfig: { city: { mode: 'inherit', overrides: { std: { range: 70, price: 1 } } } },
    pricing,
  });
  assert.equal(totals.variants.find((variant) => variant.id === 'std').range, 70);
  assert.equal(totals.variants.find((variant) => variant.id === 'std').price, 36000);
});

test('price rounding is rupee based and scheduled offers apply once to assembled totals', () => {
  assert.equal(assembleComponentPrice(10000.5, 2500.5), 12501);
  const pricing = { version: 1, packPrices: { std: 7000, pro: 11999 }, models: { city: { mode: 'components', basePrice: 33000 } } };
  setUniversalBatteryState({ packs, scooterConfig: {}, componentPricing: pricing });
  const total = getScooterVariants({ id: 'city', price: 1, variants: [] }).find((variant) => variant.id === 'std').price;
  const today = new Date('2026-05-15T12:00:00Z');
  const offer = filterCurrentOffers([{ active: true, startsOn: '2026-05-10', endsOn: '2026-05-20', scooterIds: ['city'], discountMode: 'amount', discountAmount: 2500 }], today)[0];
  assert.equal(quotePrice(total, offer, { scooterId: 'city' }).sale, 37500);
  assert.equal(filterCurrentOffers([{ active: true, startsOn: '2026-05-01', endsOn: '2026-05-14', scooterIds: ['city'], discountMode: 'amount', discountAmount: 2500 }], today).length, 0);
  const percent = quotePrice(total, { discountMode: 'percent', discountPercent: 10, priceTechnique: 'exact' }, { scooterId: 'city' });
  assert.equal(percent.list, 40000);
  assert.equal(percent.sale, 36000);
});

test('inventory save safely finds the cheapest complete component variant', () => {
  assert.equal(getCheapestVariant([]), null);
  assert.deepEqual(
    getCheapestVariant([{ id: 'larger', price: 51000 }, { id: 'lower', price: 49000 }]),
    { id: 'lower', price: 49000 },
  );
});

test('global battery price preview shows before and after starting totals for affected opted-in models', () => {
  const pricing = { version: 1, packPrices: { std: 7000, pro: 12000 }, models: { city: { mode: 'components', basePrice: 33000 }, legacy: { mode: 'legacy' } } };
  const impacts = buildBatteryPriceImpact({
    scooters: [{ id: 'city', name: 'City' }, { id: 'legacy', name: 'Legacy' }],
    packs,
    pricing,
    nextPackPrices: { std: 8500, pro: 12000 },
  });
  assert.deepEqual(impacts, [{ id: 'city', name: 'City', before: 40000, after: 41500 }]);
});

test('turning component mode off removes only its versioned opt-in and leaves source totals intact', () => {
  const legacy = { price: 41000, variants: [{ id: 'std', price: 41000 }] };
  const opted = normalizeComponentPricing({ version: 1, packPrices: { std: 7000 }, models: { city: { mode: 'components', basePrice: 33000 } } });
  const rollback = normalizeComponentPricing({ ...opted, models: {} });
  assert.equal(rollback.packPrices.std, 7000);
  assert.deepEqual(legacy, { price: 41000, variants: [{ id: 'std', price: 41000 }] });
  assert.equal(rollback.models.city, undefined);
});

test('component battery price validation rejects partial invalid amounts', () => {
  assert.equal(validateComponentPackPrices({ packPrices: { std: 7000 } }).ok, true);
  assert.equal(validateComponentPackPrices({ packPrices: { std: 0 } }).ok, false);
  assert.equal(validateComponentPackPrices({ packPrices: { std: 'bad' } }).ok, false);
});
