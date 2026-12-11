import test from 'node:test';
import assert from 'node:assert/strict';
import { makeScooterRoute } from '../api/scooter-route.js';

test('scooter fallback distinguishes a missing model, an available model and a catalog outage', async () => {
  const products = [{ id: 'new-model' }, { id: 'seo-ready', name: 'New & <Model>', description: 'A documented model available at the Chunakhali showroom.' }];
  let outage = false;
  let fetchCount = 0;
  const route = makeScooterRoute({
    env: { VITE_SUPABASE_URL: 'https://catalog.example', VITE_SUPABASE_ANON_KEY: 'public' },
    fetcher: async (url) => {
      fetchCount++;
      if (outage) return Response.json({}, { status: 503 });
      return Response.json(url.pathname.endsWith('/scooters') ? products.filter(({ id }) => url.searchParams.get('id') === `eq.${id}`) : []);
    },
    readPage: async () => '<head><title>Shop</title><meta name="robots" content="noindex,nofollow"></head><div id="root"></div>',
  });
  async function run(slug, method = 'GET', handler = route) {
    const res = {
      headers: {},
      setHeader(name, value) { this.headers[name] = value; },
      status(code) { this.code = code; return this; },
      send(body) { this.body = body; },
    };
    await handler({ method, query: { slug } }, res);
    return [res.code, res.body, res.headers['X-Robots-Tag']];
  }
  assert.equal((await run('new-model'))[0], 200);
  const [code, page, robots] = await run('seo-ready');
  assert.equal(code, 200);
  assert.equal(robots, undefined);
  assert.doesNotMatch(page, /noindex/);
  assert.match(page, /<h1>New &amp; &lt;Model&gt;<\/h1>/);
  assert.match(page, /https:\/\/biswajitpowerhub.in\/scooters\/seo-ready/);
  assert.equal((await run('not-a-model'))[0], 404);
  assert.equal((await run('not-a-model', 'HEAD'))[1], '');
  const before = fetchCount;
  assert.equal((await run('../invalid'))[0], 404);
  assert.equal(fetchCount, before);
  outage = true;
  assert.equal((await run('new-model'))[0], 503);
  assert.equal((await run('not-a-model', 'GET', makeScooterRoute({ env: { VERCEL_ENV: 'preview' } })))[0], 404);
  assert.equal((await run('not-a-model', 'GET', makeScooterRoute({ env: { VERCEL_ENV: 'production' } })))[0], 503);
});
