import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXCHANGE_DESCRIPTION, EXCHANGE_PATH, exchangeCopy } from '../src/data/exchangePage.js';
import { buildSitePhotosUpdatePayload, normalizeSitePhotos } from '../src/lib/sitePhotos.js';

test('the exchange message requests only basic vehicle facts and does not promise a quote', () => {
  assert.equal(EXCHANGE_PATH, '/petrol-bike-scooty-exchange');
  assert.match(EXCHANGE_DESCRIPTION, /Berhampore/);
  for (const lang of ['en', 'bn']) {
    const page = exchangeCopy(lang);
    assert.equal(page.steps.length, 3);
    assert.equal(page.faqs.length, 3);
    assert.equal(page.message.split('\n').length, 5);
    assert.doesNotMatch(page.message, /Aadhaar|registration number|OTP|₹/i);
  }
  assert.match(exchangeCopy('en').faqs[1][1], /in-person inspection/);
});

test('exchange photo survives a settings save and reload without overwriting other images', () => {
  const initial = normalizeSitePhotos({ hero: { url: '/hero.webp' }, about: { url: '/about.webp' } });
  assert.equal(initial.exchange.url, null);
  const photo = { url: 'https://example.com/exchange.webp', alt: 'Actual showroom trade-in' };
  const next = buildSitePhotosUpdatePayload({ ...initial, exchange: photo });
  const reloaded = normalizeSitePhotos(JSON.parse(JSON.stringify(next)).photos);
  assert.deepEqual(reloaded.exchange, photo);
  assert.equal(reloaded.hero.url, '/hero.webp');
  assert.equal(reloaded.about.url, '/about.webp');
  assert.equal(normalizeSitePhotos({ ...reloaded, exchange: { url: ' ' } }).exchange.url, null);
});
