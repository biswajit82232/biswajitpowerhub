import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeOfferWithCompatibility } from '../src/lib/offerSaveCompatibility.js';

const legacyPromo = {
  kind: 'promo',
  title: 'Showroom promotion',
  discount_text: 'Free helmet',
  discount_percent: null,
  scooter_ids: [],
  price_technique: null,
  start_date: null,
  end_date: null,
  discount_mode: null,
  discount_amount: null,
  sale_prices: {},
  active: true,
};

test('undated legacy promo retries after every optional sale/date column group is absent', async () => {
  const missing = [
    'price_technique',
    'start_date',
    'discount_mode',
    'discount_percent',
  ];
  const requests = [];
  const saved = await writeOfferWithCompatibility(async (row) => {
    requests.push({ ...row });
    const absentColumn = missing.shift();
    if (absentColumn) return { data: null, error: { message: `column promotional_offers.${absentColumn} does not exist` } };
    return { data: row, error: null };
  }, legacyPromo);

  assert.equal(requests.length, 5);
  assert.equal(saved.title, legacyPromo.title);
  for (const column of [
    'price_technique', 'start_date', 'end_date', 'discount_mode',
    'discount_amount', 'sale_prices', 'discount_percent', 'scooter_ids',
  ]) {
    assert.equal(Object.hasOwn(requests.at(-1), column), false, `${column} should be omitted on the compatible retry`);
  }
  assert.equal(requests.at(-1).active, true);
});

test('dated offers keep a clear migration error when date columns are absent', async () => {
  await assert.rejects(
    writeOfferWithCompatibility(async () => ({
      data: null,
      error: { message: 'column promotional_offers.start_date does not exist' },
    }), { ...legacyPromo, starts_on: '2026-12-01', start_date: '2026-12-01' }),
    /date windows need a database update.*add_offer_validity_dates\.sql/i,
  );
});

test('advanced amount and exact-price requests are not silently downgraded', async () => {
  await assert.rejects(
    writeOfferWithCompatibility(async () => ({
      data: null,
      error: { message: 'column promotional_offers.discount_mode does not exist' },
    }), { ...legacyPromo, kind: 'scooter_sale', discount_mode: 'amount', discount_amount: 2000 }),
    /Scooter sale needs a database update/i,
  );

  await assert.rejects(
    writeOfferWithCompatibility(async () => ({
      data: null,
      error: { message: 'column promotional_offers.price_technique does not exist' },
    }), { ...legacyPromo, kind: 'scooter_sale', discount_mode: 'percent', price_technique: 'exact' }),
    /Scooter sale needs a database update/i,
  );
});

test('missing legacy percent sale columns remain a clear migration error for a scooter sale', async () => {
  await assert.rejects(
    writeOfferWithCompatibility(async () => ({
      data: null,
      error: { message: 'column promotional_offers.discount_percent does not exist' },
    }), { ...legacyPromo, kind: 'scooter_sale', discount_mode: 'percent', discount_percent: 10, scooter_ids: ['activa'] }),
    /Scooter sale needs a database update/i,
  );
});
