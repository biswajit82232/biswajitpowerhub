import test from 'node:test';
import assert from 'node:assert/strict';
import { isAccessoryIndexable, isScooterIndexable } from './seoReady.js';

test('live catalog descriptions use the same thresholds in the site and sitemap', () => {
  const thin = { id: 'live-model', description: `  ${'x'.repeat(39)}  ` };
  const long = { ...thin, description: 'x'.repeat(40) };
  assert.equal(isAccessoryIndexable(thin), false);
  assert.equal(isAccessoryIndexable(long), true);
  assert.equal(isAccessoryIndexable({ description: long.description }), false);
  assert.equal(isScooterIndexable(thin), false);
  assert.equal(isScooterIndexable(long), true);
  assert.equal(isScooterIndexable({ id: 'activa' }), true);
});
