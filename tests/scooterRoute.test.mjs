import test from 'node:test';
import assert from 'node:assert/strict';
import { makeScooterRoute } from '../api/scooter-route.js';

test('scooter fallback distinguishes a missing model, an available model and a catalog outage', async () => {
  const products = [{ id: 'new-model' }];
  let outage = false;
  let fetchCount = 0;
  const route = makeScooterRoute({
    env: { VITE_SUPABASE_URL: 'https://catalog.example', VITE_SUPABASE_ANON_KEY: 'public' },
    fetcher: async (url) => {
      fetchCount++;
      if (outage) return Response.json({}, { status: 503 });
      return Response.json(url.pathname.endsWith('/scooters') && url.searchParams.get('id') === 'eq.new-model' ? products : []);
    },
    readPage: async (page) => page,
  });
  async function run(slug, method = 'GET') {
    const res = {
      setHeader() {},
      status(code) { this.code = code; return this; },
      send(body) { this.body = body; },
    };
    await route({ method, query: { slug } }, res);
    return [res.code, res.body];
  }
  assert.deepEqual(await run('new-model'), [200, 'app-shell.html']);
  assert.deepEqual(await run('not-a-model'), [404, '404.html']);
  assert.deepEqual(await run('not-a-model', 'HEAD'), [404, '']);
  const before = fetchCount;
  assert.deepEqual(await run('../invalid'), [404, '404.html']);
  assert.equal(fetchCount, before);
  outage = true;
  assert.equal((await run('new-model'))[0], 503);
});
