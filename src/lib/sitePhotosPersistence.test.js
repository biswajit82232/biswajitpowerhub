import test from 'node:test';
import assert from 'node:assert/strict';
import { syncSitePhotoDraft } from './sitePhotos.js';
import { commitSitePhotos } from './sitePhotosPersistence.js';

test('handover-only settings updates preserve unsaved Site Photos edits', () => {
  const previous = { hero: { url: 'saved.jpg', alt: 'Saved' }, gallery: [], models: {}, about: {}, customerHandovers: [] };
  const next = { ...previous, customerHandovers: [{ id: 'published', published: true }] };
  const dirtyDraft = { ...previous, hero: { url: 'unsaved.jpg', alt: 'New hero' } };

  const synchronized = syncSitePhotoDraft(previous, next, dirtyDraft);
  assert.deepEqual(synchronized.hero, dirtyDraft.hero);
  assert.deepEqual(synchronized.customerHandovers, next.customerHandovers);
  assert.deepEqual(previous.customerHandovers, []);
});
test('a failed cloud photo save never writes a local cache or reports success', async () => {
  const events = [];
  const next = { hero: { url: 'https://media.example/hero.webp' } };
  await assert.rejects(commitSitePhotos(next, {
    persistCloud: async () => { events.push('cloud'); throw new Error('network unavailable'); },
    syncHero: async () => events.push('hero'),
    writeLocal: () => { events.push('local'); return next; },
  }), /network unavailable/);
  assert.deepEqual(events, ['cloud']);
});

test('a successful cloud photo save updates the legacy hero fallback and then local cache', async () => {
  const events = [];
  const next = { hero: { url: 'https://media.example/hero.webp' } };
  const saved = await commitSitePhotos(next, {
    persistCloud: async () => events.push('cloud'),
    syncHero: async (url) => events.push(`hero:${url}`),
    writeLocal: (value) => { events.push('local'); return value; },
  });
  assert.equal(saved, next);
  assert.deepEqual(events, ['cloud', 'hero:https://media.example/hero.webp', 'local']);
});

test('a failed legacy hero fallback sync does not hide a successful canonical photo save', async () => {
  const events = [];
  const warn = console.warn;
  console.warn = () => {};
  try {
    await commitSitePhotos({ hero: { url: null } }, {
      persistCloud: async () => events.push('cloud'),
      syncHero: async () => { throw new Error('legacy column unavailable'); },
      writeLocal: () => { events.push('local'); return true; },
    });
  } finally {
    console.warn = warn;
  }
  assert.deepEqual(events, ['cloud', 'local']);
});
