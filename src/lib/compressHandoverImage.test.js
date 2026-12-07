import test from 'node:test';
import assert from 'node:assert/strict';
import { getHandoverDimensions, compressHandoverImage } from './compressHandoverImage.js';

test('handover dimensions preserve portrait, landscape and square ratios without upscaling', () => {
  assert.deepEqual(getHandoverDimensions(1200, 2400), { width: 800, height: 1600 });
  assert.deepEqual(getHandoverDimensions(4000, 2000), { width: 1600, height: 800 });
  assert.deepEqual(getHandoverDimensions(900, 900), { width: 900, height: 900 });
  assert.deepEqual(getHandoverDimensions(320, 640), { width: 320, height: 640 });
});

test('compression applies EXIF-aware decode and falls back to JPEG when WebP is unsupported', async () => {
  const previousBitmap = globalThis.createImageBitmap;
  const previousDocument = globalThis.document;
  let bitmapOptions;
  globalThis.createImageBitmap = async (_file, options) => {
    bitmapOptions = options;
    return { width: 900, height: 1600, close() {} };
  };
  globalThis.document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ drawImage() {} }),
      toBlob: (callback, type) => {
        callback(type === 'image/webp'
          ? new Blob([new Uint8Array(100)], { type: 'image/png' })
          : new Blob([new Uint8Array(1000)], { type: 'image/jpeg' }));
      },
    }),
  };
  try {
    const source = Object.assign(new Blob([new Uint8Array(5000)], { type: 'image/jpeg' }), { name: 'phone.jpg' });
    const result = await compressHandoverImage(source);
    assert.deepEqual(bitmapOptions, { imageOrientation: 'from-image' });
    assert.equal(result.width, 900);
    assert.equal(result.height, 1600);
    assert.equal(result.contentType, 'image/jpeg');
    assert.equal(result.file.type, 'image/jpeg');
    assert.equal(result.compressedBytes, 1000);
  } finally {
    globalThis.createImageBitmap = previousBitmap;
    globalThis.document = previousDocument;
  }
});

test('compression encodes supported photos smaller than the downscale floor', async () => {
  const previousBitmap = globalThis.createImageBitmap;
  const previousDocument = globalThis.document;
  globalThis.createImageBitmap = async () => ({ width: 600, height: 400, close() {} });
  globalThis.document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ drawImage() {} }),
      toBlob: (callback, type) => callback(new Blob([new Uint8Array(1000)], { type })),
    }),
  };
  try {
    const source = Object.assign(new Blob([new Uint8Array(3000)], { type: 'image/jpeg' }), { name: 'small.jpg' });
    const result = await compressHandoverImage(source);
    assert.equal(result.width, 600);
    assert.equal(result.height, 400);
    assert.equal(result.compressedBytes, 1000);
  } finally {
    globalThis.createImageBitmap = previousBitmap;
    globalThis.document = previousDocument;
  }
});

test('compression keeps the smallest supported encoding when every quality is above the target', async () => {
  const previousBitmap = globalThis.createImageBitmap;
  const previousDocument = globalThis.document;
  globalThis.createImageBitmap = async () => ({ width: 640, height: 480, close() {} });
  globalThis.document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ drawImage() {} }),
      toBlob: (callback, type, quality) => {
        const size = quality === 0.84 ? 500 * 1024 : quality === 0.76 ? 300 * 1024 : 360 * 1024;
        callback(new Blob([new Uint8Array(size)], { type }));
      },
    }),
  };
  try {
    const source = Object.assign(new Blob([new Uint8Array(700 * 1024)], { type: 'image/jpeg' }), { name: 'medium.jpg' });
    const result = await compressHandoverImage(source);
    assert.equal(result.width, 640);
    assert.equal(result.height, 480);
    assert.equal(result.compressedBytes, 300 * 1024);
  } finally {
    globalThis.createImageBitmap = previousBitmap;
    globalThis.document = previousDocument;
  }
});

test('corrupt or unsupported images fail instead of returning the uncompressed source', async () => {
  const previousBitmap = globalThis.createImageBitmap;
  globalThis.createImageBitmap = async () => { throw new Error('decode failed'); };
  const previousImage = globalThis.Image;
  const previousUrl = globalThis.URL;
  globalThis.Image = class { set src(_value) { this.onerror(); } };
  globalThis.URL = { createObjectURL: () => 'blob:test', revokeObjectURL() {} };
  try {
    const source = Object.assign(new Blob([new Uint8Array(10)], { type: 'image/heic' }), { name: 'bad.heic' });
    await assert.rejects(compressHandoverImage(source), /could not be decoded|not supported/i);
  } finally {
    globalThis.createImageBitmap = previousBitmap;
    globalThis.Image = previousImage;
    globalThis.URL = previousUrl;
  }
});
