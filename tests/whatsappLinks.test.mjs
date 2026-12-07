import { test } from 'node:test';
import assert from 'node:assert/strict';
import { askPriceMessage, whatsappCatalogUrl } from '../src/lib/whatsappLinks.js';

test('whatsapp catalog url uses wa.me/c with country code', () => {
  assert.equal(whatsappCatalogUrl({ whatsapp: '919635505436' }), 'https://wa.me/c/919635505436');
  assert.equal(whatsappCatalogUrl({ whatsapp: '9635505436' }), 'https://wa.me/c/919635505436');
});

test('whatsapp catalog url prefers a valid custom catalog link', () => {
  assert.equal(
    whatsappCatalogUrl({
      whatsapp: '919635505436',
      social: { whatsappCatalog: 'https://wa.me/c/919999999999' },
    }),
    'https://wa.me/c/919999999999',
  );
});

test('whatsapp catalog url ignores non-WhatsApp custom links', () => {
  assert.equal(
    whatsappCatalogUrl({
      whatsapp: '919635505436',
      social: { whatsappCatalog: 'https://example.com/catalog' },
    }),
    'https://wa.me/c/919635505436',
  );
});

test('Ask price opens a short editable draft without budget, stock or price assumptions', () => {
  assert.equal(askPriceMessage({ scooterName: ' Single Light ' }), 'Hi, what’s the price of the Single Light?');
  assert.equal(askPriceMessage({ offerTitle: 'Winter Sale' }), 'Hi, what’s the price with the “Winter Sale” offer?');
  assert.equal(askPriceMessage(), 'Hi, what are your electric scooter prices?');
  assert.equal(askPriceMessage({ scooterName: 'Zoom', locale: 'bn' }), 'নমস্কার, Zoom-এর দাম কত?');
});
