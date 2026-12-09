import assert from 'node:assert/strict';
import test from 'node:test';
import { createInFlightRead } from '../src/lib/inFlightRead.js';

test('overlapping site settings requests share one read, but settled requests are not reused', async () => {
  let calls = 0;
  const reader = createInFlightRead(() => ++calls);
  const first = reader.read();
  assert.equal(reader.read(), first);
  assert.equal(await first, 1);
  assert.equal(await reader.read(), 2);
});

test('a completed pre-save read cannot replace or clear a newer in-flight read', async () => {
  const queued = [];
  const reader = createInFlightRead(() => new Promise(resolve => queued.push(resolve)));
  const beforeSave = reader.read();
  reader.invalidate();
  const afterSave = reader.read();
  await Promise.resolve();
  queued[0]('old');
  assert.equal(await beforeSave, 'old');
  assert.equal(reader.read(), afterSave);
  queued[1]('new');
  assert.equal(await afterSave, 'new');
});

test('failing reads are not reused by later visits', async () => {
  let calls = 0;
  const reader = createInFlightRead(() => {
    if (++calls === 1) throw new Error('read failed');
    return 'recovered';
  });
  await assert.rejects(reader.read(), /read failed/);
  assert.equal(await reader.read(), 'recovered');
});
