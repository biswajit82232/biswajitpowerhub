import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSiteGalleryItems } from '../src/lib/siteGallery.js';
import { normalizeSitePhotos } from '../src/lib/sitePhotos.js';

test('site gallery includes only real photo URLs and deduplicates the same image', () => {
  const items = getSiteGalleryItems({
    hero: { url: 'https://images.example/showroom.jpg', alt: 'Front of the showroom' },
    gallery: [
      { url: 'https://images.example/showroom.jpg?width=640', alt: 'Duplicate slot' },
      { url: 'https://images.example/floor.jpg', alt: 'Showroom floor' },
      { url: null, alt: 'Empty slot' },
      { url: 'https://images.example/team.jpg', alt: '' },
    ],
    about: { url: 'https://images.example/team.jpg', alt: 'Duplicate about photo' },
  });
  assert.deepEqual(items.map((item) => item.url), [
    'https://images.example/showroom.jpg?width=640',
    'https://images.example/floor.jpg',
    'https://images.example/team.jpg',
  ]);
  assert.match(items[2].alt, /showroom photo/);
});

test('an empty Site Photos gallery does not invent placeholder images', () => {
  assert.deepEqual(getSiteGalleryItems({ gallery: [], hero: { url: null }, about: { url: null } }), []);
});

test('Site Photos keeps every gallery entry rather than truncating after three', () => {
  const gallery = Array.from({ length: 7 }, (_, index) => ({ url: `https://images.example/${index}.jpg` }));
  const normalized = normalizeSitePhotos({ gallery });
  assert.equal(normalized.gallery.length, 7);
  assert.equal(normalized.gallery[6].alt, 'Biswajit Power Hub showroom photo 7, Berhampore');
});
