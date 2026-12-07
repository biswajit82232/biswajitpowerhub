import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { applyPhotoResultToMatchingDraft, customerHandoverImagePath, customerHandoverSettingsUpdate, splitCustomerHandovers, readCustomerHandoverDrafts, writeCustomerHandoverDrafts, getPublishedCustomerHandovers, prepareCustomerHandoverForPublish } from './customerHandovers.js';
import { createSitePhotosSaveQueue } from './sitePhotosPersistence.js';
import { normalizeSitePhotos } from './sitePhotos.js';

const fixture = [
  { id: 'published-one', modelId: 'zoom', modelName: 'Zoom', imageUrl: 'https://media.example/1.webp', width: 800, height: 1200, caption: 'First', published: true },
  { id: 'duplicate-photo', modelId: 'zoom', imageUrl: 'https://media.example/1.webp?width=800', published: true },
  { id: 'draft-one', modelId: 'activa', imageUrl: 'data:image/webp;base64,AA==', width: 1200, height: 800, caption: 'Draft', published: false },
  { id: 'missing-photo', modelId: 'activa', imageUrl: '', published: true },
  { id: 'missing-model', modelId: '', imageUrl: 'https://media.example/2.webp', published: true },
];

test('public settings retain only complete published handover entries', () => {
  const sitePhotos = normalizeSitePhotos({ gallery: [{ url: 'showroom.webp' }], customerHandovers: fixture });
  assert.deepEqual(sitePhotos.customerHandovers.map((entry) => entry.id), ['published-one']);
  assert.equal(sitePhotos.customerHandovers[0].width, 800);
  assert.equal(sitePhotos.customerHandovers[0].height, 1200);
  assert.equal(sitePhotos.gallery[0].url, 'showroom.webp');
  assert.deepEqual(splitCustomerHandovers(fixture).drafts.map((entry) => entry.id), ['draft-one']);
});

test('async photo selection cannot attach one draft photo to another draft', () => {
  const draftB = { id: 'draft-b', modelId: 'zoom', caption: 'B', imageUrl: 'existing.webp' };
  const photoFromA = { imageData: 'data:image/webp;base64,AA==', width: 600, height: 900 };
  assert.equal(applyPhotoResultToMatchingDraft(draftB, 'draft-a', photoFromA), draftB);
  assert.deepEqual(applyPhotoResultToMatchingDraft({ ...draftB, id: 'draft-a' }, 'draft-a', photoFromA), {
    ...draftB,
    id: 'draft-a',
    imageUrl: '',
    ...photoFromA,
  });
});

test('local fixture supports draft create, read, edit, and remove without publishing', () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const draft = fixture.find((entry) => entry.id === 'draft-one');
  assert.equal(writeCustomerHandoverDrafts([draft], storage), true);
  assert.deepEqual(readCustomerHandoverDrafts(storage).map((entry) => entry.id), ['draft-one']);
  assert.equal(writeCustomerHandoverDrafts([{ ...draft, caption: 'Edited draft' }], storage), true);
  assert.equal(readCustomerHandoverDrafts(storage)[0].caption, 'Edited draft');
  assert.equal(writeCustomerHandoverDrafts([], storage), true);
  assert.deepEqual(readCustomerHandoverDrafts(storage), []);
  assert.deepEqual(getPublishedCustomerHandovers(fixture).map((entry) => entry.id), ['published-one']);
});

test('draft storage denial fails clearly instead of throwing or persisting a false success', () => {
  const denied = {
    getItem() { throw new Error('storage denied'); },
    setItem() { throw new Error('storage denied'); },
  };
  assert.deepEqual(readCustomerHandoverDrafts(denied), []);
  assert.equal(writeCustomerHandoverDrafts([fixture.find((entry) => entry.id === 'draft-one')], denied), false);
});

test('isolated upload → publish save → anonymous settings reload loads the saved photo at its ratio', async () => {
  const events = [];
  const original = await sharp({ create: { width: 1200, height: 800, channels: 3, background: '#4b7050' } }).png().toBuffer();
  const compressed = await sharp(original).resize({ width: 900, height: 600, fit: 'inside' }).jpeg({ quality: 75 }).toBuffer();
  const originalDataUrl = `data:image/png;base64,${original.toString('base64')}`;
  const compressedDataUrl = `data:image/jpeg;base64,${compressed.toString('base64')}`;
  const draft = { id: 'fixture-handover', modelId: 'zoom', modelName: 'Zoom', caption: 'Fixture only', imageUrl: originalDataUrl, width: 900, height: 600, published: false };
  const uploaded = await prepareCustomerHandoverForPublish(draft, async (file, id) => {
    events.push(`upload:${id}:${file.type}`);
    return compressedDataUrl;
  });
  const savedPublicSettings = { photos: { customerHandovers: [uploaded, { ...draft, id: 'unpublished-fixture' }] } };
  events.push('settings-save');

  const anonymousReload = normalizeSitePhotos(JSON.parse(JSON.stringify(savedPublicSettings.photos)));
  const visible = getPublishedCustomerHandovers(anonymousReload.customerHandovers);
  assert.deepEqual(events, ['upload:fixture-handover:image/png', 'settings-save']);
  assert.deepEqual(visible.map((item) => item.id), ['fixture-handover']);
  const imageBytes = Buffer.from(visible[0].imageUrl.split(',')[1], 'base64');
  const loadedImage = await sharp(imageBytes).metadata();
  assert.equal(loadedImage.width, visible[0].width);
  assert.equal(loadedImage.height, visible[0].height);
  assert.equal(loadedImage.width / loadedImage.height, 1.5);
});

test('a replacement image cannot overwrite the currently published image if the settings save fails', async () => {
  const storage = new Map();
  const put = async (file, id) => {
    const path = await customerHandoverImagePath(file, id);
    storage.set(path, await file.text());
    return path;
  };
  const oldImage = new File(['original portrait'], 'old.webp', { type: 'image/webp' });
  const newImage = new File(['replacement portrait'], 'new.webp', { type: 'image/webp' });
  const liveSettings = { image: await put(oldImage, 'same-handover') };
  const replacement = await put(newImage, 'same-handover');
  // No successful settings commit: the public record continues to point to the original name and bytes.
  assert.notEqual(replacement, liveSettings.image);
  assert.equal(storage.get(liveSettings.image), 'original portrait');
  assert.equal(await put(newImage, 'same-handover'), replacement);
  assert.equal(storage.size, 2);
});

test('queued handover writes carry forward sibling photos and other handovers', async () => {
  const existing = fixture[0];
  const makeRecord = (id) => ({ ...existing, id, imageUrl: `https://media.example/${id}.webp` });
  let settings = { hero: { url: 'old.jpg' }, customerHandovers: [existing] };
  const save = createSitePhotosSaveQueue({
    getCurrent: () => settings,
    setCurrent: (saved) => { settings = saved; },
    persist: async (next) => next,
  });
  await Promise.all([
    save((current) => ({ ...current, hero: { url: 'new.jpg' } })),
    save(customerHandoverSettingsUpdate('a', makeRecord('a'))),
    save(customerHandoverSettingsUpdate(existing.id)),
    save(customerHandoverSettingsUpdate('b', makeRecord('b'))),
  ]);
  assert.deepEqual(settings.customerHandovers.map((item) => item.id), ['a', 'b']);
  assert.equal(settings.hero.url, 'new.jpg');
});
