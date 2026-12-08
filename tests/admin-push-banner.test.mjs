import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('logged-in admin shell mounts the background notification prompt', async () => {
  const source = await readFile(new URL('../src/pages/admin/AdminLayout.jsx', import.meta.url), 'utf8');
  assert.match(source, /import \{ AdminPushBanner \} from '@\/components\/admin\/AdminPushBanner'/);
  assert.match(source, /<AdminInstallBanner \/>\s*<AdminPushBanner \/>/);
});

test('image drop zones open the file picker from Enter and Space', async () => {
  for (const path of [
    '../src/features/reviews/ReviewPhotoUpload.jsx',
    '../src/features/scooters/ScooterImageUpload.jsx',
    '../src/features/accessories/AccessoryImageUpload.jsx',
  ]) {
    const source = await readFile(new URL(path, import.meta.url), 'utf8');
    assert.match(source, /e\.key !== 'Enter' && e\.key !== ' '/);
    assert.match(source, /e\.preventDefault\(\)/);
  }
});
