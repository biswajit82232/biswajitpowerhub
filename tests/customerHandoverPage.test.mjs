import assert from 'node:assert/strict';
import test from 'node:test';
import { getLatestCustomerHandovers, replacePublishedCustomerHandover } from '../src/lib/customerHandovers.js';

const handover = (id, { published = true, createdAt = '2026-12-01' } = {}) => ({
  id, modelId: 'model', imageUrl: `https://example.test/${id}.webp`, published, createdAt,
});

test('the latest published handover comes first, even if its draft was created earlier', () => {
  const olderPost = handover('published-first', { createdAt: '2026-12-07' });
  const fresh = handover('published-last', { createdAt: '2026-12-01' });
  const entries = [...replacePublishedCustomerHandover([olderPost], fresh), handover('not-published', { published: false })];
  assert.deepEqual(getLatestCustomerHandovers(entries).map((item) => item.id), ['published-last', 'published-first']);
  assert.deepEqual(entries.map((item) => item.id), ['published-first', 'published-last', 'not-published']);
  assert.deepEqual(getLatestCustomerHandovers([]), []);
});
