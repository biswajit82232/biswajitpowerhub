import test from 'node:test';
import assert from 'node:assert/strict';
import { REVISION_CONFLICT_MESSAGE, REVISION_REQUIRED_MESSAGE, saveAtRevision } from '../src/lib/revisionedSave.js';
import { buildSitePhotosUpdatePayload } from '../src/lib/sitePhotos.js';

test('revisioned save rejects stale concurrent settings edits instead of overwriting', async () => {
  const state = { revision: 'r1', value: 'before' };
  const write = async (expected, value) => {
    await Promise.resolve();
    if (state.revision !== expected) return null;
    state.value = value;
    state.revision = `${expected}-${value}`;
    return { ...state };
  };
  const saves = await Promise.allSettled([
    saveAtRevision({ expectedRevision: 'r1', conditionalWrite: (revision) => write(revision, 'first') }),
    saveAtRevision({ expectedRevision: 'r1', conditionalWrite: (revision) => write(revision, 'second') }),
  ]);
  assert.equal(saves.filter((item) => item.status === 'fulfilled').length, 1);
  assert.equal(saves.find((item) => item.status === 'rejected').reason.message, REVISION_CONFLICT_MESSAGE);
});

test('revisioned save exposes storage errors for a retry rather than reporting local success', async () => {
  await assert.rejects(
    saveAtRevision({
      expectedRevision: 'r1',
      conditionalWrite: async () => { throw new Error('Network unavailable'); },
    }),
    /Network unavailable/,
  );
});

test('revisioned save refuses stale fallback form data without loading its own current revision', async () => {
  let writeCount = 0;
  await assert.rejects(
    saveAtRevision({
      expectedRevision: null,
      conditionalWrite: async () => { writeCount += 1; return { ok: true }; },
    }),
    { message: REVISION_REQUIRED_MESSAGE },
  );
  assert.equal(writeCount, 0);
});

test('photo-only save does not advance settings revision; Inventory and Battery saves can follow and repeat', async () => {
  const state = { revision: 'r1', content: { packs: [] }, photos: null };
  const photoPayload = buildSitePhotosUpdatePayload({ hero: { url: 'https://example.test/hero.webp' } });
  assert.deepEqual(Object.keys(photoPayload), ['photos']);
  state.photos = photoPayload.photos;
  assert.equal(state.revision, 'r1');

  const settingsSave = async (expectedRevision, content) => saveAtRevision({
    expectedRevision,
    conditionalWrite: async (expected) => {
      if (state.revision !== expected) return null;
      state.content = content;
      state.revision = `${expected}-next`;
      return { ...state };
    },
  });
  const inventorySaved = await settingsSave('r1', { packs: ['inventory'] });
  const batterySaved = await settingsSave(inventorySaved.revision, { packs: ['inventory', 'battery'] });
  const repeatedBatterySave = await settingsSave(batterySaved.revision, { packs: ['inventory', 'battery', 'retry'] });
  assert.deepEqual(state.photos.hero, {
    url: 'https://example.test/hero.webp',
    alt: 'Biswajit Power Hub electric scooter showroom at Chunakhali Bus Stand Berhampore Murshidabad',
  });
  assert.equal(repeatedBatterySave.content.packs.at(-1), 'retry');
});
