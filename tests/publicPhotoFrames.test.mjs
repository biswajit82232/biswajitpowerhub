import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const src = (path) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

test('full-size storefront photo components use natural dimensions', () => {
  for (const component of ['SiteImage', 'AccessoryImage']) {
    const source = src(`components/common/${component}.jsx`);
    assert.match(source, /naturalFrame\s*\?/);
    assert.match(source, /h-auto/);
    assert.match(source, /object-contain/);
  }
  for (const page of ['About', 'Gallery', 'CustomerHandovers', 'Exchange', 'AccessoryDetails']) {
    assert.match(src(`pages/public/${page}.jsx`), /naturalFrame/, page);
  }

});

test('offer graphics are resized by width and not cropped by the CDN', () => {
  const sticker = src('components/common/SaleOfferSticker.jsx');
  const offer = src('components/offers/OfferPhoto.jsx');
  for (const source of [sticker, offer]) assert.doesNotMatch(source, /resize:\s*['"]cover['"]/);
  assert.match(offer, /h-auto w-auto object-contain/);
});

test('homepage preserves the exchange link below the main photo and shopping actions', () => {
  const hero = src('components/sections/HeroCarousel.jsx');
  assert(hero.indexOf('className="clean-hero-visual"') < hero.indexOf('to={EXCHANGE_PATH}'));
  assert.match(hero, /to="\/test-ride-berhampore"/);
  assert.match(hero, /to="\/scooters"/);
  assert.match(hero, /to="\/contact"/);
});

test('scooter photos keep the original catalogue and detail frames without cropping', () => {
  const source = src('components/common/ScooterImage.jsx');
  assert.match(source, /h-full w-full object-contain object-center/);
  assert.match(source, /optimizedImageUrl\(src, displayW, 75, \{ resize: 'contain' \}\)/);
  assert.match(src('features/scooters/DealerProductCard.jsx'), /aspect-\[4\/3\]/);
  assert.match(src('features/scooters/ScooterGallery.jsx'), /aspect-\[3\/2\].*sm:aspect-\[4\/3\]/);
  assert.match(src('components/sections/HomeModelPrices.jsx'), /aspect-\[4\/3\]/);
  assert.match(src('pages/public/Compare.jsx'), /h-11 w-14/);
});
