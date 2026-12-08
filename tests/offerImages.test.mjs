import test from 'node:test';
import assert from 'node:assert/strict';
import { assertOfferImageFile, offerImageColumns, MAX_OFFER_IMAGE_BYTES } from '../src/lib/offerImages.js';

test('gift, promo and showroom sale all preserve their uploaded offer photo', () => {
  const imageUrl = 'https://example.org/offers/photo.webp';
  for (const kind of ['promo', 'free_with_purchase', 'scooter_sale']) {
    assert.deepEqual(offerImageColumns({ kind, imageUrl: ` ${imageUrl} ` }), { image_url: imageUrl });
  }
});

test('offer image omission preserves the existing value; explicit empty string removes it', () => {
  assert.deepEqual(offerImageColumns({ title: 'Renamed offer' }), {});
  assert.deepEqual(offerImageColumns({ imageUrl: '  ' }), { image_url: '' });
  assert.deepEqual(offerImageColumns({ imageUrl: null }), {});
});

test('offer upload validates type and size before decoding or storage', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/gif']) {
    assert.doesNotThrow(() => assertOfferImageFile({ type, size: MAX_OFFER_IMAGE_BYTES }));
  }
  assert.throws(() => assertOfferImageFile(undefined), /Choose a JPG/);
  assert.throws(() => assertOfferImageFile({ type: 'image/svg+xml', size: 10 }), /Choose a JPG/);
  assert.throws(() => assertOfferImageFile({ type: 'image/png', size: 0 }), /non-empty/);
  assert.throws(() => assertOfferImageFile({ type: 'image/png', size: MAX_OFFER_IMAGE_BYTES + 1 }), /10 MB/);
});
