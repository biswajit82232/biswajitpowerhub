import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterCurrentOffers, getHomepageHeroOffers, isOfferCurrentlyActive } from '../src/lib/offerValidity.js';

const now = new Date('2026-12-07T12:00:00+05:30');

test('offer date windows are inclusive and evaluated in India local time', () => {
  assert.equal(isOfferCurrentlyActive({ active: true, startsOn: '2026-12-07', endsOn: '2026-12-07' }, now), true);
  assert.equal(isOfferCurrentlyActive({ active: true, startsOn: '2026-12-08' }, now), false);
  assert.equal(isOfferCurrentlyActive({ active: true, endsOn: '2026-12-06' }, now), false);
  assert.equal(isOfferCurrentlyActive({ active: false }, now), false);
});

test('homepage active source excludes inactive, future, and expired offers', () => {
  const offers = [
    { id: 'current', active: true, startsOn: '2026-12-01', endsOn: '2026-12-31' },
    { id: 'always', active: true },
    { id: 'future', active: true, startsOn: '2026-12-08' },
    { id: 'expired', active: true, endsOn: '2026-12-06' },
    { id: 'disabled', active: false },
  ];
  assert.deepEqual(filterCurrentOffers(offers, now).map(({ id }) => id), ['current', 'always']);
});

test('hero offer selection respects the admin show-on-hero toggle and stays empty without offers', () => {
  const active = [
    { id: 'spotlight', showOnHero: true },
    { id: 'hidden', showOnHero: false },
    { id: 'default-enabled' },
  ];
  assert.deepEqual(getHomepageHeroOffers(active).map(({ id }) => id), ['spotlight', 'default-enabled']);
  assert.deepEqual(getHomepageHeroOffers([]), []);
  assert.deepEqual(getHomepageHeroOffers(null), []);
});
