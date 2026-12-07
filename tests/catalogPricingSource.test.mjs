import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCOOTERS } from '../src/data/scooters.js';
import { buildModelSeo, buildPriceFaqAnswer, catalogMinPrice } from '../src/lib/catalogCopy.js';

test('seed catalog prices are not treated as verified public pricing', () => {
  assert.equal(catalogMinPrice(SCOOTERS), null);
  assert.match(buildPriceFaqAnswer(SCOOTERS), /Ask for today’s starting price and EMI/);
  assert.doesNotMatch(buildModelSeo(SCOOTERS[0]).description, /From ₹/);
});

test('verified inventory rows can supply the public starting price', () => {
  const verified = SCOOTERS.map((scooter) => ({ ...scooter, pricingVerified: true, verifiedVariantPrices: true }));
  assert.ok(catalogMinPrice(verified) > 0);
  assert.match(buildModelSeo(verified[0]).description, /From ₹/);
});
