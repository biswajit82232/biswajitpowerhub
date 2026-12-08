import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEMI, lowestHomepageEmi } from '../src/lib/finance.js';

const settings = {
  estimateVerified: true,
  downPaymentPct: 20,
  minDownPaymentPct: 10,
  maxDownPaymentPct: 60,
  interestRate: 12,
  fileCharges: 2500,
  defaultTenure: 6,
  tenureOptions: [12, 36, 18],
};

test('homepage shows the lowest saved-term estimate at the standard down payment with fees', () => {
  const price = 40999;
  const result = lowestHomepageEmi(price, settings);
  assert.deepEqual(result, {
    emi: calculateEMI({ price, downPayment: 8200, annualRate: 12, tenureMonths: 36, fileCharges: 2500 }).emi,
    downPayment: 8200, tenureMonths: 36, annualRate: 12, fileCharges: 2500,
  });
});

test('defaults, missing stock-backed price and invalid finance data never imply a live monthly amount', () => {
  assert.equal(lowestHomepageEmi(40999, { ...settings, estimateVerified: false }), null);
  for (const price of [null, 0, NaN, '40999']) assert.equal(lowestHomepageEmi(price, settings), null);
  for (const patch of [{ downPaymentPct: 100 }, { interestRate: -1 }, { tenureOptions: [0, '12', null, 1.5] }, { fileCharges: NaN }]) {
    assert.equal(lowestHomepageEmi(40999, { ...settings, ...patch }), null);
  }
});

test('zero-interest and zero-fee terms are valid only when configured', () => {
  assert.deepEqual(lowestHomepageEmi(10000, { ...settings, downPaymentPct: 0, interestRate: 0, fileCharges: 0, tenureOptions: [10] }),
    { emi: 1000, downPayment: 0, tenureMonths: 10, annualRate: 0, fileCharges: 0 });
});
