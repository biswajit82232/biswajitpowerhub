import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCOOTERS } from '../src/data/scooters.js';
import { BATTERIES } from '../src/data/batteries.js';
import {
  adoptionPreview,
  buildVariantsFromBatteries,
  materializeScooter,
  normalizeBatteryList,
  presentScooter,
  suggestAdoption,
} from '../src/lib/batteryPricing.js';
import { applyPriceToScooter } from '../src/features/vyapar/vyaparMapping.js';

const EXPECTED = {
  'single-light': [[38999, 50, '48V / 24Ah'], [49999, 65, '48V / 40Ah']],
  'double-light': [[40999, 60, '48V / 24Ah'], [51999, 75, '48V / 40Ah']],
  activa: [[45999, 80, '48V / 24Ah'], [57999, 95, '48V / 40Ah']],
  zoom: [[42999, 70, '48V / 24Ah'], [54999, 120, '48V / 40Ah']],
};

test('demo scooters keep their current pack prices and ranges', () => {
  for (const scooter of SCOOTERS) {
    const shown = presentScooter(scooter, BATTERIES);
    const packs = shown.variants.map((variant) => [variant.price, variant.range, variant.batteryCapacity]);
    assert.deepEqual(packs, EXPECTED[scooter.id]);
    const again = presentScooter(shown, BATTERIES);
    assert.deepEqual(
      again.variants.map((variant) => [variant.price, variant.range]),
      packs.map(([price, range]) => [price, range]),
    );
  }
});

test('a new battery price and range are calculated from the scooty starting pack', () => {
  const catalog = [
    ...BATTERIES,
    {
      id: 'graphene-60',
      name: 'Graphene 60',
      voltage: 48,
      ah: 60,
      warranty: '3 years',
      extraPrice: 20000,
      extraKm: 30,
      sort: 2,
    },
  ];
  const packs = buildVariantsFromBatteries({
    price: 38999,
    range: 50,
    batteryOptions: [
      { id: 'standard' },
      { id: 'lithium-pro' },
      { id: 'graphene-60' },
    ],
  }, catalog);
  assert.deepEqual(
    packs.map((pack) => [pack.name, pack.price, pack.range]),
    [
      ['Standard', 38999, 50],
      ['Lithium Pro', 49999, 65],
      ['Graphene 60', 58999, 80],
    ],
  );
});

test('switching an old model onto the list keeps prices that do not match the extra', () => {
  const activa = {
    id: 'activa',
    name: 'Activa',
    price: 45999,
    range: 80,
    variants: [
      { id: 'standard', name: 'Standard', price: 45999, range: 80, batteryCapacity: '48V / 24Ah' },
      { id: 'lithium-pro', name: 'Lithium Pro', price: 57999, range: 95, batteryCapacity: '48V / 40Ah' },
      { id: 'special', name: 'Shop Special', price: 62000, range: 110, batteryCapacity: '60V / 50Ah' },
    ],
  };
  const { scooter, dropped } = suggestAdoption(activa, BATTERIES);
  assert.deepEqual(dropped, ['Shop Special']);
  const packs = buildVariantsFromBatteries(scooter, BATTERIES);
  assert.deepEqual(
    packs.map((pack) => [pack.id, pack.price, pack.range, pack.customPrice, pack.customRange]),
    [
      ['standard', 45999, 80, false, false],
      ['lithium-pro', 57999, 95, true, false],
    ],
  );
});

test('a model that only has the bigger pack still gets the smaller pack at the right price', () => {
  const onlyPro = {
    name: 'City',
    price: 49999,
    range: 65,
    variants: [
      { id: 'lithium-pro', name: 'Lithium Pro', price: 49999, range: 65, batteryCapacity: '48V / 40Ah' },
    ],
  };
  const { scooter, dropped } = suggestAdoption(onlyPro, BATTERIES);
  assert.deepEqual(dropped, []);
  const packs = buildVariantsFromBatteries(scooter, BATTERIES);
  assert.deepEqual(
    packs.map((pack) => [pack.id, pack.price, pack.range]),
    [
      ['standard', 38999, 50],
      ['lithium-pro', 49999, 65],
    ],
  );
});

test('saving a catalog model writes the calculated packs and keeps a real pin', () => {
  const saved = materializeScooter({
    id: 'zoom',
    price: 42999,
    range: 70,
    batteryOptions: [
      { id: 'standard' },
      { id: 'lithium-pro', price: 54999, range: 120 },
    ],
  }, BATTERIES);
  assert.equal(saved.variants[1].price, 54999);
  assert.equal(saved.variants[1].range, 120);
  assert.equal(saved.variants[1].priceOverride, 54999);
  assert.equal(saved.variants[1].catalogLinked, true);
  assert.equal(saved.batteryType, 'Standard battery');
  assert.equal(saved.batteryCapacity, '48V / 24Ah');
});

test('changing the shared extra updates every unpinned pack and leaves pins alone', () => {
  const catalog = BATTERIES.map((battery) => (
    battery.id === 'lithium-pro' ? { ...battery, extraPrice: 15000, extraKm: 20 } : battery
  ));
  const single = presentScooter(SCOOTERS.find((scooter) => scooter.id === 'single-light'), catalog);
  const zoom = presentScooter(SCOOTERS.find((scooter) => scooter.id === 'zoom'), catalog);
  assert.deepEqual(
    single.variants.map((pack) => [pack.price, pack.range]),
    [[38999, 50], [53999, 70]],
  );
  assert.deepEqual(
    zoom.variants.map((pack) => [pack.price, pack.range]),
    [[42999, 70], [54999, 120]],
  );
});

test('vyapar price sync moves the starting pack and the add-on follows', () => {
  const scooter = presentScooter(SCOOTERS.find((item) => item.id === 'single-light'), BATTERIES);
  const next = applyPriceToScooter(scooter, 40000, { previousPrice: scooter.price });
  const shown = presentScooter(next, BATTERIES);
  assert.deepEqual(
    shown.variants.map((pack) => pack.price),
    [40000, 51000],
  );
});

test('battery names that slugify to the same id stay unique', () => {
  const list = normalizeBatteryList([
    { name: 'Graphene 60', voltage: 48, ah: 60, extraPrice: 20000, extraKm: 30 },
    { name: 'Graphene 60', voltage: 48, ah: 72, extraPrice: 26000, extraKm: 40 },
  ]);
  assert.deepEqual(list.map((battery) => battery.id), ['graphene-60', 'graphene-60-2']);
});

test('adoption preview names packs that would be removed', () => {
  const preview = adoptionPreview([
    {
      id: 'city',
      name: 'City',
      price: 30000,
      range: 40,
      variants: [
        { id: 'mystery', name: 'Old Pack', price: 30000, range: 40, batteryCapacity: '36V / 12Ah' },
      ],
    },
  ], BATTERIES);
  assert.deepEqual(preview[0].dropped, ['Old Pack']);
  assert.equal(preview[0].packs.length, BATTERIES.length);
});
