import test from 'node:test';
import assert from 'node:assert/strict';
import { clearCache, fetchWithCache } from '../src/lib/cache.js';

test('catalog caches accept only the configured bounded stale window after a failed request', async () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  clearCache('pricing-cache-fixture');
  try {
    await fetchWithCache('pricing-cache-fixture', async () => ({ price: 40000 }), 1, { maxStaleSeconds: 2 });
    now = 101_000;
    const recent = await fetchWithCache('pricing-cache-fixture', async () => { throw new Error('offline'); }, 1, { maxStaleSeconds: 2 });
    assert.deepEqual(recent, { price: 40000 });
    now = 103_000;
    await assert.rejects(
      fetchWithCache('pricing-cache-fixture', async () => { throw new Error('offline'); }, 1, { maxStaleSeconds: 2 }),
      /offline/,
    );
  } finally {
    Date.now = originalNow;
    clearCache('pricing-cache-fixture');
  }
});
