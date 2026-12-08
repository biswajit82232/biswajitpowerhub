import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canObserveViewport, riseProps } from '../src/lib/motion.js';

test('public content renders without an entrance in server, older browser, or reduced motion contexts', () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    assert.equal(canObserveViewport(), false);
    assert.deepEqual(riseProps(), { initial: false });

    globalThis.window = { matchMedia: () => ({ matches: false }) };
    assert.equal(canObserveViewport(), false);
    assert.deepEqual(riseProps(), { initial: false });

    globalThis.window.IntersectionObserver = () => {};
    globalThis.window.matchMedia = () => ({ matches: true });
    assert.equal(canObserveViewport(), true);
    assert.deepEqual(riseProps(), { initial: false });

    globalThis.window.matchMedia = () => ({ matches: false });
    const props = riseProps(0.08);
    assert.equal(props.transition.delay, 0.08);
    assert.equal(props.whileInView.y, 0);
    assert.equal('opacity' in props.initial, false);
  } finally {
    if (prior) Object.defineProperty(globalThis, 'window', prior);
    else delete globalThis.window;
  }
});
