import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getCheapestVariant,
  getStartingPrice,
  getVariantById,
  withVariant,
} from '../src/lib/scooterVariants.js';

const scooter = {
  id: 'zoom',
  price: 42999,
  variants: [
    { id: 'standard', name: 'Standard', price: 42999, range: 70 },
    { id: 'lithium-pro', name: 'Lithium Pro', price: 54999, range: 120 },
  ],
};

test('getStartingPrice uses cheapest positive pack price', () => {
  assert.equal(getStartingPrice(scooter), 42999);
});

test('getStartingPrice ignores zero and NaN pack prices', () => {
  const broken = {
    ...scooter,
    price: 41000,
    variants: [
      { id: 'bad', name: 'Bad', price: 0, range: 50 },
      { id: 'ok', name: 'Ok', price: 39999, range: 60 },
      { id: 'nan', name: 'NaN', price: NaN, range: 40 },
    ],
  };
  assert.equal(getStartingPrice(broken), 39999);
  assert.equal(getCheapestVariant(broken)?.id, 'ok');
});

test('getStartingPrice falls back to base price when packs are empty', () => {
  assert.equal(getStartingPrice({ price: 38999, variants: [] }), 38999);
});

test('getVariantById does not silently swap unknown ids', () => {
  assert.equal(getVariantById(scooter, 'missing'), null);
  assert.equal(withVariant(scooter, 'missing').selectedVariant, undefined);
  assert.equal(withVariant(scooter, 'lithium-pro').price, 54999);
});
