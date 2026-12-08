import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createReviewPhotoHandler, normalizeReviewPhoto, ReviewPhotoError } from '../api/review-photo.js';

const env = {
  SUPABASE_URL: 'https://test.invalid',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-for-tests-only',
};

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(k, v) { this.headers[k] = v; },
    status(s) { this.statusCode = s; return this; },
    json(x) { this.body = x; return this; },
    end() { return this; },
  };
}

test('normalizeReviewPhoto accepts a tiny PNG and returns webp bytes', async () => {
  const png = await sharp({
    create: { width: 32, height: 32, channels: 3, background: { r: 20, g: 40, b: 80 } },
  }).png().toBuffer();
  const out = await normalizeReviewPhoto(png.toString('base64'));
  assert.ok(out.length > 0);
  assert.ok(out.length <= 400 * 1024);
  const meta = await sharp(out).metadata();
  assert.equal(meta.format, 'webp');
});

test('normalizeReviewPhoto rejects non-base64 and oversized payloads', async () => {
  await assert.rejects(() => normalizeReviewPhoto('!!!'), (err) => err instanceof ReviewPhotoError && err.status === 400);
  await assert.rejects(() => normalizeReviewPhoto('a'.repeat(4_000_000)), (err) => err instanceof ReviewPhotoError && err.status === 413);
});

test('review-photo handler requires JSON and configured credentials', async () => {
  const uploads = [];
  const handler = createReviewPhotoHandler({
    env: {},
    ipLimiter: () => true,
    uploadObject: async (...args) => { uploads.push(args); return 'https://test.invalid/x.webp'; },
  });
  const res = mockRes();
  await handler({ method: 'POST', headers: { 'content-type': 'application/json' }, body: { base64: 'aaaa' } }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(uploads.length, 0);
});

test('review-photo handler uploads a valid image through the service role path', async () => {
  const png = await sharp({
    create: { width: 48, height: 48, channels: 3, background: { r: 90, g: 10, b: 10 } },
  }).png().toBuffer();
  const uploads = [];
  const handler = createReviewPhotoHandler({
    env,
    ipLimiter: () => true,
    uploadObject: async (url, key, path, file) => {
      uploads.push({ url, key, path, bytes: file.length });
      return `${url}/storage/v1/object/public/review-photos/${path}`;
    },
  });
  const res = mockRes();
  await handler({
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' },
    body: { base64: png.toString('base64') },
  }, res);
  assert.equal(res.statusCode, 200);
  assert.match(res.body.url, /\/reviews\/.+\.webp$/);
  assert.equal(uploads.length, 1);
  assert.equal(uploads[0].key, env.SUPABASE_SERVICE_ROLE_KEY);
  assert.match(uploads[0].path, /^reviews\/.+\.webp$/);
});

test('review-photo handler rate-limits repeat callers', async () => {
  const png = await sharp({
    create: { width: 16, height: 16, channels: 3, background: { r: 1, g: 2, b: 3 } },
  }).png().toBuffer();
  let allowed = true;
  const handler = createReviewPhotoHandler({
    env,
    ipLimiter: () => {
      const ok = allowed;
      allowed = false;
      return ok;
    },
    uploadObject: async () => 'https://test.invalid/ok.webp',
  });
  const first = mockRes();
  await handler({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { base64: png.toString('base64') },
  }, first);
  assert.equal(first.statusCode, 200);

  const second = mockRes();
  await handler({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { base64: png.toString('base64') },
  }, second);
  assert.equal(second.statusCode, 429);
});
