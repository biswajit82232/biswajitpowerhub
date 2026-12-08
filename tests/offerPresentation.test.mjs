import test from 'node:test';
import assert from 'node:assert/strict';
import { currentPublicOffers, hasOfferDiscount, millisUntilNextShowroomDay } from '../src/lib/offerPresentation.js';

test('public offers exclude expired, upcoming and inactive rows at the showroom date boundary', () => {
  const now = new Date('2026-12-08T18:30:00.000Z');
  const offers = [
    { id: 'ends', active: true, endsOn: '2026-12-08' },
    { id: 'starts', active: true, startsOn: '2026-12-09' },
    { id: 'future', active: true, startsOn: '2026-12-10' },
    { id: 'draft', active: false },
    { active: true },
  ];
  assert.deepEqual(currentPublicOffers(offers, now).map(({ id }) => id), ['starts']);
  assert.equal(millisUntilNextShowroomDay(now.valueOf() - 1), 1);
});

test('red treatment follows explicit discounts, not coupons, gifts or sticker prices', () => {
  assert.equal(hasOfferDiscount({ kind: 'scooter_sale', discountPercent: 8, scooterIds: ['activa'] }), true);
  assert.equal(hasOfferDiscount({ kind: 'scooter_sale', discountMode: 'amount', discountAmount: 100, scooterIds: ['activa'] }), true);
  assert.equal(hasOfferDiscount({ kind: 'scooter_sale', discountMode: 'sticker', discountPercent: 8, scooterIds: ['activa'] }), false);
  assert.equal(hasOfferDiscount({ kind: 'scooter_sale', discountPercent: 8, scooterIds: [] }), false);
  assert.equal(hasOfferDiscount({ kind: 'free_with_purchase', discountText: '₹500 OFF' }), false);
  assert.equal(hasOfferDiscount({ kind: 'promo', discountText: '₹500 OFF' }), true);
  assert.equal(hasOfferDiscount({ kind: 'promo', discountText: '১০% ছাড়' }), true);
  assert.equal(hasOfferDiscount({ kind: 'promo', promoCode: 'HELLO', discountText: 'Gift on purchase' }), false);
  assert.equal(hasOfferDiscount({ kind: 'promo', discountText: '₹500 cashback' }), false);
  assert.equal(hasOfferDiscount({ kind: 'promo', discountText: '₹500' }), false);
});
