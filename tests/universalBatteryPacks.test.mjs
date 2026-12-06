import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createUniversalPack,
  normalizeUniversalPacks,
  packIdsForScooter,
  resolveVariantsFromCatalog,
  setUniversalBatteryState,
} from '../src/lib/universalBatteryPacks.js';
import { getScooterVariants, getStartingPrice } from '../src/lib/scooterVariants.js';

const packs = normalizeUniversalPacks([
  createUniversalPack({
    id: 'standard',
    name: 'Standard',
    chemistryId: 'lead-acid',
    voltage: 48,
    ah: 24,
    defaultPrice: 40000,
    defaultRange: 60,
    appliesToAll: true,
  }),
  createUniversalPack({
    id: 'lithium-pro',
    name: 'Lithium Pro',
    chemistryId: 'lithium-pro',
    voltage: 48,
    ah: 40,
    defaultPrice: 55000,
    defaultRange: 100,
    appliesToAll: true,
  }),
  createUniversalPack({
    id: 'graphene',
    name: 'Graphene',
    chemistryId: 'graphene',
    voltage: 48,
    ah: 32,
    defaultPrice: 52000,
    defaultRange: 85,
    appliesToAll: false,
    scooterIds: ['zoom'],
  }),
]);

test('auto-add packs apply to every scooter by default', () => {
  const ids = packIdsForScooter('activa', packs, {});
  assert.deepEqual(ids, ['standard', 'lithium-pro']);
});

test('limited packs only attach to listed scooters', () => {
  assert.ok(packIdsForScooter('zoom', packs, {}).includes('graphene'));
  assert.equal(packIdsForScooter('activa', packs, {}).includes('graphene'), false);
});

test('custom mode lets a scooter pick a subset', () => {
  const ids = packIdsForScooter('activa', packs, {
    activa: { mode: 'custom', packIds: ['lithium-pro'], overrides: {} },
  });
  assert.deepEqual(ids, ['lithium-pro']);
});

test('resolveVariantsFromCatalog applies price overrides', () => {
  const variants = resolveVariantsFromCatalog(
    { id: 'activa' },
    packs,
    {
      activa: {
        mode: 'inherit',
        packIds: [],
        overrides: { standard: { price: 38999, range: 55 } },
      },
    },
  );
  const standard = variants.find((v) => v.id === 'standard');
  assert.equal(standard.price, 38999);
  assert.equal(standard.range, 55);
  assert.equal(standard.batteryCapacity, '48V / 24Ah');
});

test('getScooterVariants prefers the universal catalog registry', () => {
  setUniversalBatteryState({ packs, scooterConfig: {} });
  const scooter = {
    id: 'activa',
    price: 1,
    variants: [{ id: 'legacy', name: 'Legacy', price: 111, range: 10 }],
  };
  const variants = getScooterVariants(scooter);
  assert.equal(variants.length, 2);
  assert.equal(getStartingPrice(scooter), 40000);
  setUniversalBatteryState({ packs: [], scooterConfig: {} });
});
