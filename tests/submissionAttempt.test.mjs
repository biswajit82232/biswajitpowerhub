import assert from 'node:assert/strict';
import test from 'node:test';
import { createSubmissionId, createSubmissionAttempt, isDuplicateSubmission } from '../src/features/leads/submissionAttempt.js';

test('in-flight double submit is ignored; retry reuses the same row ID', async () => {
  let created = 0;
  const a = createSubmissionAttempt(() => 'row-' + ++created);
  let timeout;
  const request = a.run((_, id) => {
    assert.equal(id, 'row-1');
    return new Promise((_resolve, reject) => { timeout = reject; });
  }, { name: 'Fixture' });
  assert.equal(a.pending, true);
  assert.equal(await a.run(() => assert.fail('duplicate write'), { name: 'Fixture' }), false);
  timeout(new Error('timed out'));
  await assert.rejects(request, /timed out/);
  assert.equal(a.pending, false);
  assert.equal(await a.run((_, id) => assert.equal(id, 'row-1'), { name: 'Fixture' }), true);
  assert.equal(await a.run((_, id) => assert.equal(id, 'row-2'), { name: 'Fixture' }), true);
});

test('edited data gets a new attempt and unrelated conflict is still an error', async () => {
  let created = 0;
  const a = createSubmissionAttempt(() => 'row-' + ++created);
  await assert.rejects(a.run(() => { throw new Error('network error'); }, { time: '10:00' }));
  await a.run((_, id) => assert.equal(id, 'row-2'), { time: '10:30' });
  const duplicate = { code: '23505', message: 'duplicate key value violates unique constraint "test_rides_pkey"' };
  assert.equal(isDuplicateSubmission(duplicate, 'test_rides', 'row-2'), true);
  assert.equal(isDuplicateSubmission(duplicate, 'callbacks', 'row-2'), false);
  assert.equal(isDuplicateSubmission(duplicate, 'test_rides'), false);
});

test('UUID generation works without randomUUID on HTTP or older browsers', () => {
  const id = createSubmissionId({ getRandomValues(bytes) { return bytes.fill(255); } });
  assert.equal(id, 'ffffffff-ffff-4fff-bfff-ffffffffffff');
});
