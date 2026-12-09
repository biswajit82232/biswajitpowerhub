import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdminBadgeLoader } from '../src/pages/admin/adminShellBadges.js';

test('shell combines ordinary refreshes and reruns once when invalidated during loading', async () => {
  const deferred = [];
  const committed = [];
  const loader = createAdminBadgeLoader(() => new Promise((resolve) => deferred.push(resolve)), (data) => committed.push(data));
  const first = loader.refresh();
  assert.equal(loader.refresh(), first);
  const afterMutation = loader.refresh(true);
  assert.equal(loader.refresh(true), afterMutation);
  await Promise.resolve();
  assert.equal(deferred.length, 1);
  deferred[0]({ total: 1 });
  await first;
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(deferred.length, 2);
  deferred[1]({ total: 2 });
  await afterMutation;
  assert.deepEqual(committed, [{ total: 1 }, { total: 2 }]);
});

test('closing shell prevents updates and future requests, and failures are recoverable', async () => {
  let release;
  let calls = 0;
  const committed = [];
  const loader = createAdminBadgeLoader(() => {
    calls += 1;
    if (calls === 1) return Promise.reject(new Error('network'));
    return new Promise((resolve) => { release = resolve; });
  }, (data) => committed.push(data));
  await loader.refresh();
  assert.deepEqual(committed, []);
  const second = loader.refresh();
  await Promise.resolve();
  loader.close();
  release({ total: 1 });
  await second;
  await loader.refresh(true);
  assert.equal(calls, 2);
  assert.deepEqual(committed, []);
});
