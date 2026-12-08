import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createPowerHubDeskHandler } from '../api/power-hub-desk.js';
import { enquiryDates, prepareCatalogueChange } from '../src/lib/powerHubDesk.js';

const model = { id: 'activa', name: 'Activa Pro', basePrice: 41999, stockStatus: 'in_stock', compatibleBatteryIds: ['acid'], specs: { topSpeed: 25 } };
const battery = { id: 'acid', name: 'Acid', price: 20000, stockStatus: 'in_stock', specs: { voltage: 60 } };
const { payload } = { payload: { models: [model], batteries: [battery] } };
const basic = { method: 'POST', headers: { authorization: 'Bearer sample.test.jwt.authorized', 'content-type': 'application/json' } };
const env = { SUPABASE_URL: 'https://test.invalid', SUPABASE_ANON_KEY: 'only-the-public-credential', SUPABASE_SERVICE_ROLE_KEY: 'never-use' };
const draft = { revision: 6, payload };
const postId = '1dcb414c-b91e-4e80-acfc-05847050a834';

function fixture({ isAdmin = true, validUser = true, dbError = null, conflict = null } = {}) {
  const calls = [];
  const state = { draft: structuredClone(draft), posts: [], changes: [] };
  const ok = (data) => ({ data, error: null });
  const makeClient = (url, key, opts) => {
    calls.push(['auth', url, key, opts]);
    return {
      auth: { getUser: async () => validUser ? ok({ user: { id: 'owner' } }) : { error: {}, data: null } },
      async rpc(name, input) {
        calls.push(['rpc', name, input]);
        if (name === 'is_admin') return ok(isAdmin);
        if (name !== 'power_hub_desk_catalog_change') throw Error('Unexpected RPC');
        if (conflict) return { error: { code: conflict }, data: null };
        state.draft = { revision: state.draft.revision + 1, payload: input.p_payload };
        return ok(state.draft.revision);
      },
      from(table) {
        calls.push(['from', table]);
        let filter, range, duplicate, catalogRevision, maximum;
        const sel = {
          select() { return this; }, eq(key, value) { if (key === 'archived') filter = value; if (key === 'catalog_revision') catalogRevision = value; return this; },
          range(start, end) { range = [start, end]; return this; }, gte() { return this; }, lt() { return this; },
          order() { return this; }, limit(n) { maximum = n; return this; },
          single() {
            if (table === 'catalog_admin_drafts') return Promise.resolve(ok(state.draft));
            return Promise.resolve(duplicate ? { error: { code: '23505' } } : ok(state.posts[0]));
          },
          maybeSingle() { return Promise.resolve(ok(table === 'power_hub_desk_history' ? state.changes.find((x) => x.catalog_revision === catalogRevision) || null : state.posts[0])); },
          insert(x) { calls.push(['insert', table, x]); duplicate = state.posts.some((p) => p.id === x.id); if (!duplicate) state.posts.unshift(x); return this; },
          update(x) { calls.push(['update', table, x]); state.posts[0] = { ...state.posts[0], ...x }; return this; },
          then(resolve) {
            const result = table === 'power_hub_desk_history' && dbError
              ? { error: { code: dbError } } : { ...ok(table === 'power_hub_post_drafts' ? state.posts.filter((post) => filter === undefined || Boolean(post.archived) === filter).slice(range?.[0] || 0, range ? range[1] + 1 : undefined) : table === 'power_hub_desk_history' ? state.changes.slice(0, maximum) : []), count: 4 };
            resolve(result);
          },
        };
        return sel;
      },
      storage: { from() { return {
        getPublicUrl: (path) => ok({ publicUrl: `https://test.invalid/storage/v1/object/public/scooter-images/${path}` }),
        upload: async (path, file) => { calls.push(['upload', path, file.length]); return ok({ path }); },
        remove: async (p) => { calls.push(['remove', p]); return ok([]); },
      }; } },
    };
  };
  const handler = createPowerHubDeskHandler({ makeClient, env });
  return {
    state, calls,
    async send(req) {
      const res = { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k] = v; }, status(s) { this.statusCode = s; return this; }, json(x) { this.body = x; return this; } };
      return handler(req, res);
    },
  };
}

test('draft transformation changes stock without touching a price, pictures or other models', () => {
  const x = prepareCatalogueChange(payload, { operation: 'catalog.stock', kind: 'model', id: 'activa', stockStatus: 'low_stock', price: 1 });
  assert.deepEqual(x.payload.models[0], { ...model, imageUrl: '', stockStatus: 'low_stock' });
  assert.deepEqual(x.payload.batteries[0], battery);
  assert.equal(payload.models[0].stockStatus, 'in_stock');
});
test('a new item is private and unavailable, duplicate and unexpected IDs are refused', () => {
  const item = prepareCatalogueChange(payload, { operation: 'catalog.add', kind: 'model', id: 'new-scoot', name: 'New scoot', price: 1000, stockStatus: 'in_stock' }).payload.models[1];
  assert.equal(item.stockStatus, 'out_of_stock');
  assert.deepEqual(item.compatibleBatteryIds, []);
  assert.throws(() => prepareCatalogueChange(payload, { operation: 'catalog.add', kind: 'model', id: 'activa', name: 'Duplicate', price: 100 }), /already exists/);
  assert.throws(() => prepareCatalogueChange(payload, { operation: 'catalog.edit', kind: '__proto__', id: 'activa', name: 'Bad kind' }), /Choose model/);
});
test('enquiry report window is bounded and UTC-safe', () => {
  assert.deepEqual(enquiryDates(7, new Date('2026-12-08T17:30:00Z')), { since: '2026-12-01T17:30:00.000Z', until: '2026-12-08T17:30:00.000Z' });
  for (const value of [0, 91, '7', 1.5]) assert.throws(() => enquiryDates(value));
});
test('authorization fails closed before database reads for guests, expired sessions and non-admins', async () => {
  const guest = fixture();
  const a = await guest.send({ method: 'GET', headers: {} });
  assert.equal(a.statusCode, 401);
  assert.match(a.headers['Cache-Control'], /no-store/);
  assert.deepEqual(guest.calls, []);
  for (const [cfg, code] of [[{ isAdmin: false }, 403], [{ validUser: false }, 401]]) {
    const f = fixture(cfg);
    assert.equal((await f.send({ ...basic, method: 'GET' })).statusCode, code);
    assert.equal(f.calls.some((x) => x[0] === 'from'), false);
    assert.equal(f.calls[0][2], 'only-the-public-credential');
  }
});
test('draft update uses only the audited RPC and rejects stale writes', async () => {
  const f = fixture();
  const body = { operation: 'catalog.stock', revision: 6, kind: 'battery', id: 'acid', stockStatus: 'out_of_stock' };
  const one = await f.send({ ...basic, body });
  assert.deepEqual(one.body, { revision: 7 });
  assert.equal(f.state.draft.payload.batteries[0].stockStatus, 'out_of_stock');
  assert.equal((await f.send({ ...basic, body })).statusCode, 409);
  assert.equal(f.calls.filter((x) => x[1] === 'power_hub_desk_catalog_change').length, 1);
});
test('publish, arbitrary table writes, permanent deletion and malformed requests are refused', async () => {
  const f = fixture();
  for (const operation of ['publish_admin_catalog_draft', 'catalog.price', 'catalog.publish', 'post.publish', 'post.delete', 'sql', '__proto__']) {
    assert.equal((await f.send({ ...basic, body: { operation } })).statusCode, 400);
  }
  assert.equal((await f.send({ ...basic, method: 'DELETE' })).statusCode, 405);
  assert.equal((await f.send({ ...basic, body: '{' })).statusCode, 400);
  assert.equal((await f.send({ ...basic, headers: { ...basic.headers, 'content-type': 'text/plain' }, body: {} })).statusCode, 415);
  assert.equal(f.calls.some((x) => x[0] === 'from'), false);
});
test('post creation, archive and restore stay in the private table', async () => {
  const f = fixture();
  assert.equal((await f.send({ ...basic, body: { operation: 'post.create', id: postId, title: 'Trial post', body: 'Private text.', channel: 'website' } })).statusCode, 200);
  assert.equal((await f.send({ ...basic, body: { operation: 'post.archive', id: postId, revision: 0 } })).statusCode, 200);
  assert.equal(f.state.posts[0].archived, true);
  assert.equal((await f.send({ ...basic, body: { operation: 'post.restore', id: postId, revision: 1 } })).statusCode, 200);
  assert.equal(f.state.posts[0].archived, false);
  assert.ok(f.calls.filter((x) => x[0] === 'from').every((x) => x[1] === 'power_hub_post_drafts'));
});
test('image bytes are decoded before upload and only managed WebP files are attached', async () => {
  const b = { operation: 'photo.add', revision: 6, id: 'activa' };
  const f = fixture();
  assert.equal((await f.send({ ...basic, body: { ...b, base64: Buffer.from('<svg/>').toString('base64') } })).statusCode, 400);
  assert.equal(f.calls.some((x) => x[0] === 'upload'), false);
  const bytes = await sharp({ create: { width: 48, height: 24, channels: 3, background: '#137' } }).png().toBuffer();
  const upload = await f.send({ ...basic, body: { ...b, base64: bytes.toString('base64') } });
  assert.equal(upload.statusCode, 200);
  const [url] = f.state.draft.payload.models[0].imageUrls;
  assert.match(url, /^https:\/\/test\.invalid\/storage\/v1\/object\/public\/scooter-images\/inventory\/activa\/.+\.webp$/);
  assert.equal((await f.send({ ...basic, body: { operation: 'photo.detach', revision: 7, id: 'activa', position: 1 } })).statusCode, 200);
  assert.equal(f.calls.some((x) => x[0] === 'remove'), false);
  assert.deepEqual(f.state.draft.payload.models[0].imageUrls, []);
});
test('setup error is explicit; no preflight writes or uploads', async () => {
  const f = fixture({ dbError: 'PGRST205' });
  const a = await f.send({ ...basic, body: { operation: 'photo.add', revision: 6, id: 'activa', base64: 'aaaa' } });
  assert.equal(a.statusCode, 503);
  assert.match(a.body.error, /one-time database setup/);
  assert.equal(f.calls.some((x) => x[0] === 'upload' || x[1] === 'power_hub_desk_catalog_change'), false);
});
test('reports return only category totals and timestamps, never customer records', async () => {
  const f = fixture();
  const r = await f.send({ ...basic, body: { operation: 'report.enquiries', days: 7, table: 'private-table' } });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(Object.keys(r.body).sort(), ['counts', 'since', 'until']);
  assert.deepEqual(r.body.counts, { leads: 4, callbacks: 4, testRides: 4, services: 4, messages: 4 });
  assert.equal(f.calls.some((x) => x.includes('private-table')), false);
});

test('active and archived posts are paged separately and older drafts stay accessible', async () => {
  const f = fixture();
  f.state.posts = Array.from({ length: 90 }, (_, i) => ({ title: 'Draft ' + i, archived: i < 62 }));
  const first = await f.send({ ...basic, method: 'GET' });
  assert.equal(first.body.posts[0].title, 'Draft 62');
  assert.equal(first.body.posts.length, 20);
  assert.deepEqual(first.body.postPage, { archived: false, offset: 0, pageSize: 20, hasMore: true });
  const archived = await f.send({ ...basic, body: { operation: 'post.list', archived: true, offset: 60 } });
  assert.deepEqual(archived.body.posts.map((item) => item.title), ['Draft 60', 'Draft 61']);
  assert.equal(archived.body.postPage.hasMore, false);
  assert.equal((await f.send({ ...basic, body: { operation: 'post.list', archived: 'false', offset: 0 } })).statusCode, 400);
});

test('a lost create reply can be recovered by its UUID without duplicating or changing a post', async () => {
  const f = fixture();
  const body = { operation: 'post.create', id: postId, title: 'Saturday offer', body: 'Owner review only', channel: 'website' };
  assert.equal((await f.send({ ...basic, body })).statusCode, 200);
  assert.equal((await f.send({ ...basic, body })).statusCode, 200);
  assert.equal(f.state.posts.length, 1);
  assert.equal((await f.send({ ...basic, body: { ...body, title: 'Changed' } })).statusCode, 409);
  const lookup = await f.send({ ...basic, body: { operation: 'post.get', id: postId } });
  assert.equal(lookup.body.post.title, 'Saturday offer');
  assert.equal(f.state.posts.length, 1);
});

test('catalogue undo remains available past the latest 25 unrelated post edits', async () => {
  const f = fixture();
  f.state.changes = [...Array.from({ length: 30 }, () => ({ catalog_revision: null })), { id: 1, catalog_revision: 6 }];
  const res = await f.send({ ...basic, method: 'GET' });
  assert.equal(res.body.changes.length, 25);
  assert.equal(res.body.changes.some((x) => x.catalog_revision === 6), false);
  assert.equal(res.body.canUndoCatalog, true);
  f.state.draft.revision = 7;
  assert.equal((await f.send({ ...basic, method: 'GET' })).body.canUndoCatalog, false);
});
