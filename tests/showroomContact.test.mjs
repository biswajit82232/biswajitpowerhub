import test from 'node:test';
import assert from 'node:assert/strict';
import { makeShowroomContactHandler } from '../api/showroom-contact.js';

const env = { VITE_SUPABASE_URL: 'https://mock.supabase.example', VITE_SUPABASE_ANON_KEY: 'test-anon-token' };

async function invoke({ method = 'GET', fetcher, settings = env, headers } = {}) {
  const out = { headers: {} };
  const response = {
    setHeader(k, v) { out.headers[k.toLowerCase()] = v; },
    status(code) { out.status = code; return this; },
    send(body) { out.body = body; return this; },
  };
  const handler = makeShowroomContactHandler({ fetcher, env: settings });
  await handler({ method, headers, url: '/api/showroom-contact?phone=invalid&url=https://attacker.invalid' }, response);
  return out;
}

test('only the fixed public contact projection is fetched and saved call numbers render in order', async () => {
  const fetched = [];
  const out = await invoke({ fetcher: async (url, options) => {
    fetched.push({ url, options });
    return { ok: true, json: async () => [{
      phones: ['+91 90000 00000', '08000000000', '9000000000', '<img onerror=alert(1)>', '5000000000'],
      whatsapp: '917000000000',
      ignored: 'not part of phone output',
    }] };
  } });
  assert.equal(out.status, 200);
  assert.equal(out.headers['cache-control'], 'no-store');
  assert.equal(out.headers['x-robots-tag'], 'noindex, follow');
  assert.match(out.headers['content-type'], /^text\/html/);
  assert.equal(fetched.length, 1);
  assert.equal(fetched[0].url, 'https://mock.supabase.example/rest/v1/site_settings?select=phones,whatsapp&id=eq.1');
  assert.equal(fetched[0].options.method, 'GET');
  assert.equal(fetched[0].options.redirect, 'error');
  assert.equal(fetched[0].options.headers.apikey, env.VITE_SUPABASE_ANON_KEY);
  assert.deepEqual([...out.body.matchAll(/href="tel:([^"]+)"/g)].map((match) => match[1]), ['+919000000000', '+918000000000']);
  assert.match(out.body, /href="https:\/\/wa\.me\/917000000000"/);
  assert.doesNotMatch(out.body, /onerror|5000000000|not part|attacker|test-anon-token/);
});

test('without usable fresh settings, retain only a usable address and stable visit links', async () => {
  for (const fetcher of [
    async () => { throw new Error('404'); },
    async () => ({ ok: false }),
    async () => ({ ok: true, json: async () => [] }),
    async () => ({ ok: true, json: async () => [{ phones: ['123'], whatsapp: 'abc' }] }),
    async () => ({ ok: true, json: async () => [{}, {}] }),
  ]) {
    const out = await invoke({ fetcher });
    assert.equal(out.status, 200);
    assert.match(out.body, /Chunakhali Bus Stand/);
    assert.match(out.body, /Get directions/);
    assert.match(out.body, /href="\/contact"/);
    assert.doesNotMatch(out.body, /href="tel:|wa\.me/);
  }
});

test('non-GET and unusable environment never contact the upstream', async () => {
  let called = 0;
  const fetcher = async () => { called++; };
  for (const method of ['POST', 'HEAD', 'OPTIONS', 'DELETE']) {
    const out = await invoke({ method, fetcher });
    assert.equal(out.status, 405);
    assert.equal(out.headers.allow, 'GET');
  }
  const out = await invoke({ fetcher, settings: { ...env, VITE_SUPABASE_URL: 'https://mock.supabase.example/not-an-origin' } });
  assert.match(out.body, /Get directions/);
  assert.equal(called, 0);
});

test('the separately configured WhatsApp destination may be a full international number', async () => {
  const out = await invoke({ fetcher: async () => ({
    ok: true, json: async () => [{ phones: ['9000000000'], whatsapp: '+1 (202) 555-0199' }],
  }) });
  assert.match(out.body, /href="https:\/\/wa\.me\/12025550199"/);
  assert.match(out.body, /href="tel:\+919000000000"/);
});

test('static storefront routes send customers to the current directory instead of fixed phone links', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const path of ['../index.html', '../scripts/fallback-prerender.mjs']) {
    const htmlSource = await readFile(new URL(path, import.meta.url), 'utf8');
    assert.match(htmlSource, /href="\/api\/showroom-contact"/);
    assert.doesNotMatch(htmlSource, /href="tel:|href="https:\/\/wa\.me\/\d/);
  }
});

test('JSON recovery returns only validated showroom numbers in saved order', async () => {
  const headers = { accept: 'application/json' };
  const out = await invoke({ headers, fetcher: async () => ({
    ok: true, json: async () => [{ phones: ['+91 90000 00000', '8000000000', '9000000000', '<img>'], whatsapp: '918000000000' }],
  }) });
  assert.equal(out.headers.vary, 'Accept');
  assert.equal(out.headers['cache-control'], 'no-store');
  assert.match(out.headers['content-type'], /^application\/json/);
  assert.deepEqual(JSON.parse(out.body), { phones: ['9000000000', '8000000000'] });
  const failed = await invoke({ headers, fetcher: async () => ({ ok: false }) });
  assert.deepEqual(JSON.parse(failed.body), { phones: [] });
});
