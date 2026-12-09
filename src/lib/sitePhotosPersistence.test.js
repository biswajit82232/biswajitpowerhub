import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSitePhotos, buildSitePhotosUpdatePayload, syncSitePhotoDraft } from './sitePhotos.js';
import { commitSitePhotos, createSitePhotosSaveQueue } from './sitePhotosPersistence.js';

test('handover-only settings updates preserve unsaved Site Photos edits', () => {
  const previous = { hero: { url: 'saved.jpg', alt: 'Saved' }, gallery: [], models: {}, about: {}, customerHandovers: [] };
  const next = { ...previous, customerHandovers: [{ id: 'published', published: true }] };
  const dirtyDraft = { ...previous, hero: { url: 'unsaved.jpg', alt: 'New hero' } };

  const synchronized = syncSitePhotoDraft(previous, next, dirtyDraft);
  assert.deepEqual(synchronized.hero, dirtyDraft.hero);
  assert.deepEqual(synchronized.customerHandovers, next.customerHandovers);
  assert.deepEqual(previous.customerHandovers, []);
});

test('queued settings saves apply against the latest committed photo collection', async () => {
  let current = { hero: { url: 'old.jpg' }, customerHandovers: [] };
  const events = [];
  const save = createSitePhotosSaveQueue({
    getCurrent: () => current,
    setCurrent: (next) => { current = next; },
    persist: async (next) => {
      events.push(next);
      if (events.length === 1) await new Promise((resolve) => setTimeout(resolve, 10));
      return next;
    },
  });
  const sitePhotosSave = save((latest) => ({ ...latest, hero: { url: 'new.jpg' } }));
  const handoverSave = save((latest) => ({ ...latest, customerHandovers: [{ id: 'published' }] }));
  await Promise.all([sitePhotosSave, handoverSave]);
  assert.equal(current.hero.url, 'new.jpg');
  assert.equal(current.customerHandovers[0].id, 'published');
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


test('entrance has an independent slot and survives the save and read round trip', () => {
  const portrait = { url: 'https://media.example/entrance.webp', alt: 'Our entrance from the bus stand' };
  const settings = { hero: { url: 'https://media.example/hero.webp' }, entrance: portrait, gallery: [{ url: 'https://media.example/gallery.webp' }] };
  const saved = buildSitePhotosUpdatePayload(settings);
  assert.deepEqual(normalizeSitePhotos(saved.photos).entrance, portrait);
  assert.equal(saved.photos.hero.url, settings.hero.url);
  assert.equal(saved.photos.gallery[0].url, settings.gallery[0].url);
  assert.equal(normalizeSitePhotos({ ...settings, entrance: { url: null } }).entrance.url, null);
  assert.equal(normalizeSitePhotos({}).entrance.url, null);
});

test('publishing a handover while editing preserves the unsaved entrance photo', () => {
  const previous = normalizeSitePhotos(null);
  const next = { ...previous, customerHandovers: [{ id: 'example', published: true }] };
  const draft = { ...previous, entrance: { url: 'entrance.webp', alt: 'Unsaved entrance' } };
  assert.deepEqual(syncSitePhotoDraft(previous, next, draft).entrance, draft.entrance);
});
