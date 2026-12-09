import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { heroImageSources, optimizedImageUrl } from '../src/lib/imageCdn.js';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('hero preloads only uncropped, width-only responsive storage renditions', () => {
  const image = 'https://test.invalid/storage/v1/object/public/photos/hero.webp';
  const sources = heroImageSources(image);
  assert.equal(new URL(sources.href).searchParams.get('width'), '480');
  for (const item of [sources.href, ...sources.srcSet.split(', ').map((item) => item.split(' ')[0])]) {
    const params = new URL(item).searchParams;
    assert.ok(params.has('width'));
    assert.ok(!params.has('height'));
    assert.equal(params.get('resize'), 'contain');
  }
  assert.equal(new URL(optimizedImageUrl(image, 240, 75, { height: 120 })).searchParams.get('resize'), 'cover');
  assert.equal(new URL(optimizedImageUrl(image, 240, 75, { resize: 'fill' })).searchParams.get('resize'), 'fill');
  assert.match(read('src/components/sections/HeroCarousel.jsx'), /\bpreserveRatio\b/);
  const staticRenderer = read('scripts/fallback-prerender.mjs');
  const heroFunctions = staticRenderer.split('function heroResponsiveAttrs')[1].split('async function buildNoindexCatalogRoutes')[0];
  assert.match(heroFunctions, /heroImageSources\(heroUrl\)/);
  assert.match(heroFunctions, /height:auto;object-fit:contain/);
  assert.doesNotMatch(heroFunctions, /16\/7|object-fit:cover|min-height/);
});
test('public routes use accessible in-flow skeletons without a logo splash or timer', () => {
  const layout = read('src/components/layout/PublicLayout.jsx');
  assert.doesNotMatch(layout, /BootIntro|setTimeout/);
  assert.match(layout, /Suspense fallback={<PublicMain><RouteLoader/);
  const loading = read('src/components/ui/Loading.jsx');
  assert.match(loading, /data-loading-skeleton/);
  assert.match(loading, /role="status"/);
  assert.match(loading, /aria-busy="true"/);
  assert.doesNotMatch(loading, /setTimeout|PageLoader|public-route-progress/);
  assert.match(read('src/pages/admin/AdminLayout.jsx'), /Suspense fallback={<RouteLoader/);
  assert.match(read('src/index.css'), /prefers-reduced-motion: no-preference[^{}]*\{\s*\.bph-skeleton::before/);
});
test('review links and manual fallback controls survive removing non-review text', () => {
  const source = read('src/components/sections/GoogleReviewsWidget.jsx');
  assert.match(source, /Leave a Review on Google/);
  assert.match(source, /Read current reviews on Google Maps/);
  assert.match(source, /Previous selected reviews/);
  assert.match(source, /Next selected reviews/);
  assert.match(source, /sandbox="allow-scripts allow-popups"/);
  assert.doesNotMatch(source, /Pause moving reviews|Selected review source:|Visited our showroom\?|From the Chunakhali showroom/);
});
