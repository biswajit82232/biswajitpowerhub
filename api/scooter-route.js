import { readFile } from 'node:fs/promises';
import { publishedCatalogToScooters } from '../src/lib/catalogWorkspace.js';
import { SCOOTERS } from '../src/data/scooters.js';

export function makeScooterRoute({ fetcher = globalThis.fetch, env = process.env,
  readPage = (name) => readFile(new URL(`../dist/${name}`, import.meta.url), 'utf8') } = {}) {
  return async function scooterRoute(req, res) {
    const finish = (status, body) => res.status(status).send(req.method === 'HEAD' ? '' : body);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, follow');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      return finish(405, 'Method not allowed');
    }
    const id = req.query?.slug;
    try {
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(id)) {
        return finish(404, await readPage('404.html'));
      }
      const base = new URL(env.VITE_SUPABASE_URL);
      const key = env.VITE_SUPABASE_ANON_KEY;
      if (base.protocol !== 'https:' || !key) throw new Error('Catalog configuration unavailable');
      const request = (path) => fetcher(new URL(path, base.origin), {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        redirect: 'error',
        signal: AbortSignal.timeout(3000),
      });
      const publication = await request('/rest/v1/catalog_publications?select=payload&is_active=eq.true&limit=1');
      let models;
      if (publication.ok) {
        const rows = await publication.json();
        if (!Array.isArray(rows)) throw new Error('Malformed publication');
        if (rows.length) {
          models = publishedCatalogToScooters(rows[0].payload);
          if (!models.length) throw new Error('Invalid published catalog');
        }
      } else {
        const error = await publication.json().catch(() => ({}));
        if (!['PGRST205', '42P01'].includes(error.code)) throw new Error('Publication unavailable');
      }
      if (!models) {
        const response = await request(`/rest/v1/scooters?select=id&id=eq.${id}&limit=1`);
        if (!response.ok) throw new Error('Legacy catalog unavailable');
        const rows = await response.json();
        if (!Array.isArray(rows)) throw new Error('Malformed legacy catalog');
        models = [...rows, ...SCOOTERS];
      }
      return models.some((model) => model.id === id)
        ? finish(200, await readPage('app-shell.html'))
        : finish(404, await readPage('404.html'));
    } catch {
      res.setHeader('Retry-After', '60');
      return finish(503, '<h1>Catalog temporarily unavailable</h1><p><a href="/scooters">Browse scooters</a></p>');
    }
  };
}

export default makeScooterRoute();
