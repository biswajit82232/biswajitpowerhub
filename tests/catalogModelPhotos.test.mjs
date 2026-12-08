import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createCatalogWorkspaceService } from '../src/features/scooters/catalogWorkspaceService.js';
import { createCatalogModelPhotoUploader } from '../src/features/scooters/catalogModelPhotoService.js';
import { catalogModelPhotoPath, catalogModelPhotoUrls, isCatalogModelUploadUrl, modelPhotoFileError, scooterPrimaryPhoto } from '../src/lib/catalogModelPhotos.js';
import { publishedCatalogToScooters, validateCatalogDraft } from '../src/lib/catalogWorkspace.js';

const idA = '00000000-0000-4000-8000-000000000001';
const idB = '00000000-0000-4000-8000-000000000002';
const root = 'https://fixture.supabase.co/storage/v1/object/public/scooter-images/';
const imgA = root + catalogModelPhotoPath('city-runner', idA);
const imgB = root + catalogModelPhotoPath('city-runner', idB);
const legacy = 'https://old.example/photo.jpg';
const fixture = (imageUrls) => ({
  models: [{
    id: 'city-runner', name: 'City Runner', basePrice: 32000, stockStatus: 'low_stock',
    compatibleBatteryIds: ['pack'], imageUrl: legacy, ...(imageUrls === undefined ? {} : { imageUrls }),
  }],
  batteries: [{ id: 'pack', name: 'Pack', price: 8000, stockStatus: 'in_stock' }],
});

test('the optional ordered photo array survives existing draft and publish RPCs without altering price or stock', async () => {
  const calls = [];
  let stored = null;
  const service = createCatalogWorkspaceService({
    from() {
      return { select() { return this; }, eq() { return this; }, single: async () => ({ data: { id: 1, revision: 3, payload: stored } }) };
    },
    async rpc(name, params) {
      calls.push(name);
      if (name === 'save_admin_catalog_draft') {
        assert.equal(params.p_expected_revision, 2);
        stored = JSON.parse(JSON.stringify(params.p_payload));
        return { data: [{ revision: 3, payload: stored }] };
      }
      assert.equal(params.p_expected_revision, 3);
      return { data: [{ id: 'mock-publication', payload: JSON.parse(JSON.stringify(stored)) }] };
    },
  });
  const saved = await service.saveDraft(2, fixture([imgB, imgA]));
  assert.deepEqual(saved.payload.models[0].imageUrls, [imgB, imgA]);
  assert.equal(saved.payload.models[0].imageUrl, legacy);
  assert.deepEqual((await service.loadDraft()).payload, saved.payload);
  const [publicModel] = publishedCatalogToScooters((await service.publishDraft(3, null)).payload);
  assert.deepEqual(publicModel.images, [imgB, imgA]);
  assert.equal(publicModel.image, imgB);
  assert.equal(publicModel.price, 40000);
  assert.equal(publicModel.stock, 'low_stock');
  assert.equal(scooterPrimaryPhoto(publicModel, legacy), imgB);
  assert.deepEqual(calls, ['save_admin_catalog_draft', 'publish_admin_catalog_draft']);
});

test('absence preserves the original cover, explicit removal never mixes in old Site Photos', () => {
  assert.equal(publishedCatalogToScooters(fixture())[0].image, legacy);
  const [none] = publishedCatalogToScooters(fixture([]));
  assert.deepEqual(none.images, []);
  assert.equal(scooterPrimaryPhoto(none, legacy), null);
  assert.equal(scooterPrimaryPhoto({images: [imgA]}, legacy), legacy);
});

test('reject non-model, unsafe, duplicate or too many uploads without exposing invalid historical media', () => {
  assert.equal(isCatalogModelUploadUrl(imgA, 'other-model'), false);
  assert.equal(isCatalogModelUploadUrl(imgA + '?query=1', 'city-runner'), false);
  assert.equal(isCatalogModelUploadUrl('javascript:alert(1)', 'city-runner'), false);
  assert.throws(() => catalogModelPhotoPath('../other', idA));
  for (const bad of [[imgA, imgA], [legacy], Array(7).fill(imgB), 'invalid']) assert.equal(validateCatalogDraft(fixture(bad)).ok, false);
  const [safe] = publishedCatalogToScooters(fixture([imgB, legacy, imgA, imgB]));
  assert.deepEqual(safe.images, [imgB, imgA]);
  assert.deepEqual(catalogModelPhotoUrls(fixture([]).models[0]), []);
  assert.match(modelPhotoFileError({type:'image/svg+xml', size:100}), /JPEG/);
  assert.match(modelPhotoFileError({type:'image/jpeg', size:9 * 1024 * 1024}), /8 MB/);
});

test('uploads only prepared WebP to the existing storage policy, unique path, no overwrite/deletion', async () => {
  const calls = [];
  const photo = new File(['photo'], 'portrait.png', { type: 'image/png' });
  const webp = new File(['mock-webp'], 'portrait.webp', { type: 'image/webp' });
  const client = { storage: { from(bucket) {
    assert.equal(bucket, 'scooter-images');
    return {
      async upload(...args) { calls.push(args); return { error: null }; },
      getPublicUrl: (path) => ({ data: { publicUrl: root + path } }),
    };
  } } };
  const upload = createCatalogModelPhotoUploader(client, { uuid: () => idA, prepare: async (source) => { assert.equal(source, photo); return { file: webp }; } });
  assert.equal(await upload(photo, 'city-runner'), imgA);
  assert.deepEqual(calls, [[catalogModelPhotoPath('city-runner', idA), webp, { upsert: false, contentType: 'image/webp' }]]);
  await assert.rejects(createCatalogModelPhotoUploader(client, { uuid: () => idA, prepare: async () => ({ file: photo }) })(photo, 'city-runner'), /WebP/);
  await assert.rejects(createCatalogModelPhotoUploader(null)(photo, 'city-runner'), /storage is unavailable/);
});

test('existing SQL stores the JSON unchanged and existing storage rule restricts inserts to admins', async () => {
  const migration = await readFile(new URL('../supabase/migrations/add_private_catalog_workspace.sql', import.meta.url), 'utf8');
  assert.match(migration, /set payload = p_payload/);
  assert.match(migration, /values \(v_draft\.payload, v_active, true, auth\.uid\(\)\)/);
  const policy = await readFile(new URL('../supabase/migrations/harden_rls_storage_and_rpc.sql', import.meta.url), 'utf8');
  assert.match(policy, /for insert\s+to authenticated\s+with check \(bucket_id = 'scooter-images' and public\.is_admin\(\)\)/);
});
