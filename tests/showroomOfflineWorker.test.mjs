import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = await readFile(new URL('../public/showroom-offline-sw.js', import.meta.url), 'utf8');
function makeWorker(network) {
  const handlers = new Map();
  const fallback = new Response('offline only');
  const log = [];
  class FixtureRequest {
    constructor(path, options) { Object.assign(this, { path, options }); }
  }
  vm.runInNewContext(source, {
    URL, Request: FixtureRequest, fetch: network,
    self: {
      addEventListener(type, cb) { handlers.set(type, cb); },
      location: { origin: 'https://www.example.com' },
      clients: { claim() { log.push('claim'); } },
    },
    caches: {
      open(key) { log.push(key); return { add(request) { log.push(request.path); } }; },
      keys: () => ['bph-admin-cache', 'third-party', 'bph-public-offline-v0', 'bph-public-offline-v1'],
      delete(key) { log.push(['delete', key]); },
      match(path, { cacheName }) { return path === '/offline.html' && cacheName === 'bph-public-offline-v1' ? fallback : null; },
    },
  });
  function request(path, opts = {}) {
    let response;
    handlers.get('fetch')({
      request: { url: new URL(path, 'https://www.example.com').href, method: 'GET', mode: 'navigate', ...opts },
      respondWith(value) { response = value; },
    });
    return response;
  }
  async function dispatch(type) {
    let promise;
    handlers.get(type)({ waitUntil(value) { promise = value; } });
    await promise;
  }
  return { log, fallback, request, dispatch };
}

test('stores only its fallback and cleans just its own older fallback cache', async () => {
  const worker = makeWorker(async () => {});
  await worker.dispatch('install');
  await worker.dispatch('activate');
  assert.deepEqual(worker.log, ['bph-public-offline-v1', '/offline.html', ['delete', 'bph-public-offline-v0'], 'claim']);
});

test('only handles storefront GET navigation and never replaces an HTTP error', async () => {
  for (const status of [200, 404, 503]) {
    const response = new Response('unchanged', { status });
    const worker = makeWorker(async () => response);
    assert.equal(await worker.request('/scooters'), response);
  }
  const worker = makeWorker(async () => { throw new Error('disconnected'); });
  assert.equal(await worker.request('/offers'), worker.fallback);
  for (const path of ['/admin', '/ADMIN/login', '/crm/bookings', '/api/test', '/offline.html', '/showroom-offline-sw.js', '/sitemap.xml', '/admin%2flogin', 'https://offsite.example/']) {
    assert.equal(worker.request(path), undefined, path);
  }
  assert.equal(worker.request('/contact', { method: 'POST' }), undefined);
  assert.equal(worker.request('/scooters', { mode: 'cors' }), undefined);
});
