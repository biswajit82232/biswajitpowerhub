import { readFile } from 'node:fs/promises';
import { publishedCatalogToScooters } from '../src/lib/catalogWorkspace.js';
import { isScooterIndexable } from '../src/data/seoReady.js';
import { SCOOTERS } from '../src/data/scooters.js';

const NOT_FOUND = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scooter not found | Biswajit Power Hub</title><main><h1>Scooter not found</h1><p><a href="/scooters">Browse current scooters</a></p></main></html>';
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function makeScooterRoute({ fetcher = globalThis.fetch, env = process.env,
  readPage = (name) => readFile(new URL(`../dist/${name}`, import.meta.url), 'utf8') } = {}) {
  return async function scooterRoute(req, res) {
    const finish = (status, body, indexable = false) => {
      if (!indexable) res.setHeader('X-Robots-Tag', 'noindex, follow');
      return res.status(status).send(req.method === 'HEAD' ? '' : body);
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      return finish(405, 'Method not allowed');
    }
    const id = req.query?.slug;
    try {
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(id)) {
        return finish(404, NOT_FOUND);
      }
      const key = env.VITE_SUPABASE_ANON_KEY;
      // A preview built without a catalog intentionally shows only demo models.
      if (env.VERCEL_ENV === 'preview' && !key && !env.VITE_SUPABASE_URL) {
        return SCOOTERS.some((model) => model.id === id)
          ? finish(200, await readPage('app-shell.html'))
          : finish(404, NOT_FOUND);
      }
      const base = new URL(env.VITE_SUPABASE_URL);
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
        const response = await request(`/rest/v1/scooters?select=id,name,description&id=eq.${id}&limit=1`);
        if (!response.ok) throw new Error('Legacy catalog unavailable');
        const rows = await response.json();
        if (!Array.isArray(rows)) throw new Error('Malformed legacy catalog');
        models = [...rows, ...SCOOTERS];
      }
      const model = models.find((item) => item.id === id);
      if (!model) return finish(404, NOT_FOUND);
      const shell = await readPage('app-shell.html');
      if (!isScooterIndexable(model)) return finish(200, shell);

      // Give new public slugs useful content even before the next static build.
      // The preview's Vercel host rule still supplies its own noindex header.
      const label = escapeHtml(model.name || id);
      const description = escapeHtml(model.description || 'Contact the Chunakhali showroom to confirm available battery packs and current pricing.');
      const page = shell
        .replace(/<link\s+rel="(?:canonical|alternate)"[^>]*>/gi, '')
        .replace(/<meta\s+(?:property="og:(?:url|title|description)"|name="twitter:(?:title|description)")[^>]*>/gi, '')
        .replace(/<meta name="robots"[^>]*>/i, '')
        .replace(/<title>[^<]*<\/title>/i, () => `<title>${label} | Biswajit Power Hub</title>`)
        .replace(/<meta\s+name="description"[^>]*>/i, '')
        .replace('</head>', () => `<meta name="description" content="${description}"><link rel="canonical" href="https://biswajitpowerhub.in/scooters/${id}"></head>`)
        .replace(/<div id="root"><\/div>/i, () => `<div id="root"><main><h1>${label}</h1><p>${description}</p><p><a href="/scooters">Browse current scooters</a></p></main></div>`);
      return finish(200, page, true);
    } catch {
      res.setHeader('Retry-After', '60');
      return finish(503, '<h1>Catalog temporarily unavailable</h1><p><a href="/scooters">Browse scooters</a></p>');
    }
  };
}

export default makeScooterRoute();
