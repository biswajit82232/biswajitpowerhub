import assert from 'node:assert/strict';
import test from 'node:test';
import { imageLoadStage } from '../src/lib/imageLoadStage.js';

test('missing model, accessory and site photos start at zero instead of crashing', () => {
  for (const src of [undefined, null, '', '/part.jpg']) {
    assert.equal(imageLoadStage(null, src), 0);
  }
});
test('keeps the fallback stage only for the same current URL', () => {
  assert.equal(imageLoadStage({src:'/a.jpg',stage:1}, '/a.jpg'), 1);
  assert.equal(imageLoadStage({src:'/a.jpg',stage:2}, '/b.jpg'), 0);
});
