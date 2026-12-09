import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { buildPayload } from '../api/admin-notify.js';
import receiveClientError from '../api/client-error.js';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('push payloads retain signed-in links but no customer fields', () => {
  const record = { name: 'Private name', phone: '9999991234', message: 'Private message', scooter: 'Private model' };
  for (const table of ['callbacks', 'test_rides', 'service_bookings', 'contact_messages', 'reviews']) {
    const payload = buildPayload(table, record);
    assert.match(payload.url, /^\/admin\//);
    assert.match(payload.body, /Sign in/);
    assert.doesNotMatch(JSON.stringify(payload), /Private|1234/);
  }
  assert.equal(buildPayload('constructor'), null);
});

test('telemetry endpoint only records fixed categories', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  let status;
  const res = { status(n) { status = n; return this; }, end() {}, json() {} };
  await receiveClientError({
    method: 'POST',
    body: { message: 'Private', path: '/Private', stack: 'Private', area: 'admin', source: 'error-boundary' },
  }, res);
  assert.equal(status, 204);
  assert.deepEqual(log.mock.calls[0].arguments, ['[client-error]', '{"source":"error-boundary","area":"admin"}']);
  await receiveClientError({ method: 'POST', body: { source: 'Private' } }, res);
  assert.equal(log.mock.callCount(), 1);
});

test('admin worker preserves storefront cache and shows a usable offline response', async () => {
  const listener = {};
  const purged = [];
  vm.runInNewContext(read('public/admin/sw.js'), {
    self: {
      addEventListener: (event, callback) => { listener[event] = callback; },
      location: { origin: 'https://store.example' },
      clients: { claim: async () => {} },
    },
    caches: {
      keys: async () => ['bph-admin-v7', 'bph-admin-v8', 'bph-showroom-offline-v1', 'other'],
      delete: async (key) => { purged.push(key); },
    },
    fetch: async () => { throw new Error('Network unavailable'); },
    URL, Response,
  });
  await new Promise((resolve) => listener.activate({ waitUntil: (p) => p.then(resolve) }));
  assert.deepEqual(purged, ['bph-admin-v7']);
  const response = await new Promise((resolve) => listener.fetch({
    request: { url: 'https://store.example/admin/callbacks', method: 'GET', mode: 'navigate' },
    respondWith: resolve,
  }));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(await response.text(), /Reconnect and reload/);
});

test('finance settings reject invalid numbers and inconsistent terms without changing the saved settings', async () => {
  const { validateFinanceSettings } = await import('../src/lib/finance.js');
  const { FINANCE_DEFAULTS } = await import('../src/config/finance.js');
  assert.doesNotThrow(() => validateFinanceSettings(FINANCE_DEFAULTS));
  for (const change of [
    { interestRate: -1 }, { fileCharges: NaN }, { maxDownPaymentPct: 100 },
    { tenureOptions: [0, 12] }, { defaultTenure: 330 }, { petrolMileageKmPerLitre: 0 },
  ]) {
    assert.throws(() => validateFinanceSettings({ ...FINANCE_DEFAULTS, ...change }));
  }
});
