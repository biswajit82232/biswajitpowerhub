/**
 * Build-time sitemap + robots.txt generator.
 * Includes static pages, SEO landings, location pages, guides, and SEO-ready scooters.
 * Accessory detail URLs with substantive seed copy are included; thin stubs stay out.
 */
import { EV_MISSION_PATH } from '../src/data/evMission.js';
import { EXCHANGE_PATH } from '../src/data/exchangePage.js';
import { CUSTOMER_HANDOVER_PAGE } from '../src/data/customerHandoverPage.js';
import { PRICE_COMPARISON } from '../src/data/priceComparison.js';
import { writeFileSync } from 'fs';
import { isAccessoryIndexable, isScooterIndexable, SEO_READY_SCOOTER_IDS } from '../src/data/seoReady.js';
import { SERVICE_LOCATIONS } from '../src/data/locations.js';
import { BLOG_POSTS } from '../src/data/blogPosts.js';
import { ACCESSORIES } from '../src/data/accessories.js';
import { loadEnv } from './load-env.mjs';
import { publishedCatalogToScooters } from '../src/lib/catalogWorkspace.js';

const env = loadEnv();
const BASE = (env.VITE_SITE_URL || 'https://biswajitpowerhub.in').replace(/\/$/, '');

async function fetchPublicRows(table, fields) {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const query = new URLSearchParams({ select: fields, order: 'name.asc' });
    const response = await fetch(`${url}/rest/v1/${table}?${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    console.warn(`[sitemap] ${table} anonymous read failed: ${error.message}`);
    return null;
  }
}

async function fetchActiveCatalogPublication() {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const response = await fetch(`${url}/rest/v1/catalog_publications?select=id,version,payload&is_active=eq.true&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!response.ok) {
    const body = await response.text();
    let code = '';
    try { code = JSON.parse(body)?.code || ''; } catch { /* not JSON */ }
    if (response.status === 404 || code === 'PGRST205' || code === '42P01') return null;
    throw new Error(`[sitemap] Active catalog could not be checked safely (HTTP ${response.status} ${code}).`);
  }
  const rows = await response.json();
  return Array.isArray(rows) ? rows[0] || null : null;
}

const STATIC_PAGES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/scooters', priority: '0.9', changefreq: 'weekly' },
  { path: '/best-electric-scooters-berhampore', priority: '0.9', changefreq: 'weekly' },
  { path: '/electric-scooter-near-me-berhampore', priority: '0.9', changefreq: 'weekly' },
  { path: '/battery-scooty-berhampore', priority: '0.9', changefreq: 'weekly' },
  { path: '/areas-we-serve', priority: '0.85', changefreq: 'weekly' },
  { path: '/low-budget-electric-scooters-berhampore', priority: '0.85', changefreq: 'weekly' },
  { path: '/no-licence-electric-scooters-west-bengal', priority: '0.85', changefreq: 'weekly' },
  { path: '/service/battery', priority: '0.7', changefreq: 'monthly' },
  { path: '/battery-upgrade-berhampore', priority: '0.8', changefreq: 'monthly' },
  { path: '/test-ride-berhampore', priority: '0.8', changefreq: 'monthly' },
  ...SERVICE_LOCATIONS.map((l) => ({ path: l.path, priority: '0.85', changefreq: 'weekly' })),
  { path: '/guides', priority: '0.8', changefreq: 'weekly' },
  ...BLOG_POSTS.map((p) => ({ path: p.path, priority: '0.75', changefreq: 'monthly' })),
  { path: '/accessories', priority: '0.65', changefreq: 'weekly' },
  { path: '/community', priority: '0.7', changefreq: 'weekly' },
  { path: '/compare', priority: '0.5', changefreq: 'monthly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: PRICE_COMPARISON.path, priority: '0.7', changefreq: 'monthly' },
  { path: EV_MISSION_PATH, priority: '0.7', changefreq: 'monthly' },
  { path: EXCHANGE_PATH, priority: '0.8', changefreq: 'monthly' },
  { path: '/wholesale', priority: '0.65', changefreq: 'monthly' },
  { path: '/service', priority: '0.7', changefreq: 'monthly' },
  { path: '/warranty-service-help', priority: '0.65', changefreq: 'monthly' },
  { path: '/finance', priority: '0.75', changefreq: 'monthly' },
  { path: '/finance-terms', priority: '0.55', changefreq: 'monthly' },
  { path: '/offers', priority: '0.7', changefreq: 'weekly' },
  { path: CUSTOMER_HANDOVER_PAGE.path, priority: '0.55', changefreq: 'weekly' },
  { path: '/gallery', priority: '0.55', changefreq: 'monthly' },
  { path: '/sales-terms', priority: '0.3', changefreq: 'yearly' },
  { path: '/contact', priority: '0.85', changefreq: 'monthly' },
  { path: '/social', priority: '0.55', changefreq: 'monthly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly' },
  { path: '/privacy', priority: '0.3', changefreq: 'yearly' },
];

function urlEntry(loc, priority, changefreq) {
  return `  <url>
    <loc>${loc}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

const activeCatalogPublication = await fetchActiveCatalogPublication();
const [liveScooters, liveAccessories] = await Promise.all([
  activeCatalogPublication ? Promise.resolve(null) : fetchPublicRows('scooters', 'id,name,description'),
  fetchPublicRows('accessories', 'id,name,description'),
]);
const publishedScooters = activeCatalogPublication
  ? publishedCatalogToScooters(activeCatalogPublication.payload)
  : null;
if (activeCatalogPublication && !publishedScooters.length) {
  throw new Error('[sitemap] Active catalog publication is empty or invalid; refusing to list legacy models.');
}
const scooterRows = activeCatalogPublication
  ? publishedScooters
  : (liveScooters ?? SEO_READY_SCOOTER_IDS.map((id) => ({ id })));
const scooterIds = [...new Set(scooterRows
  .filter(isScooterIndexable)
  .map((row) => String(row.id)))];
const accessoryRows = liveAccessories ?? ACCESSORIES;
const indexableAccessories = accessoryRows.filter(isAccessoryIndexable);

const urls = [
  ...STATIC_PAGES.map((p) => urlEntry(`${BASE}${p.path === '/' ? '/' : p.path}`, p.priority, p.changefreq)),
  ...scooterIds.map((id) => urlEntry(`${BASE}/scooters/${id}`, '0.85', 'weekly')),
  ...indexableAccessories.map((a) => urlEntry(`${BASE}/accessories/${a.id}`, '0.5', 'monthly')),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

const robots = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /dealership
Disallow: /updates
Disallow: /ad-landing

Sitemap: ${BASE}/sitemap.xml
`;

writeFileSync('public/sitemap.xml', sitemap);
writeFileSync('public/robots.txt', robots);
console.log(
  `[sitemap] Generated ${urls.length} URLs for ${BASE} (${scooterIds.length} scooters, ${SERVICE_LOCATIONS.length} locations, ${BLOG_POSTS.length} guides, ${indexableAccessories.length} accessories)`,
);
