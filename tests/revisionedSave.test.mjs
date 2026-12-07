import test from 'node:test';
import assert from 'node:assert/strict';
import { REVISION_CONFLICT_MESSAGE, saveAtRevision } from '../src/lib/revisionedSave.js';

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
