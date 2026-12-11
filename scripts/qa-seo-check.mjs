import { EV_MISSION_PATH } from '../src/data/evMission.js';
import { EXCHANGE_PATH } from '../src/data/exchangePage.js';
import { CUSTOMER_HANDOVER_PAGE } from '../src/data/customerHandoverPage.js';
import { PRICE_COMPARISON, PRICE_EXAMPLES } from '../src/data/priceComparison.js';
/**
 * Lightweight post-build SEO sanity check (no test runner in package.json).
 * Run after `npm run build`.
 */
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { LICENCE_ANSWER_EN, LICENCE_GUIDE_DESCRIPTION } from '../src/lib/catalogLicence.js';
import { SERVICE_LOCATIONS } from '../src/data/locations.js';

const DIST = 'dist';
const routes = [
  '/',
  '/scooters',
  '/scooters/activa',
  '/scooters/zoom',
  '/scooters/single-light',
  '/scooters/double-light',
  '/best-electric-scooters-berhampore',
  '/electric-scooter-near-me-berhampore',
  '/battery-scooty-berhampore',
  '/areas-we-serve',
  '/low-budget-electric-scooters-berhampore',
  '/no-licence-electric-scooters-west-bengal',
  '/battery-upgrade-berhampore',
  '/service/battery',
  '/test-ride-berhampore',
  ...SERVICE_LOCATIONS.map((l) => l.path),
  '/guides',
  '/guides/no-licence-electric-scooter-rules-west-bengal',
  '/guides/electric-vs-petrol-cost-berhampore',
  '/guides/battery-upgrade-guide-berhampore',
  '/guides/first-time-buyer-guide-murshidabad',
  '/guides/emi-finance-tips-electric-scooter',
  '/contact',
  '/community',
  '/about',
  PRICE_COMPARISON.path,
  EXCHANGE_PATH,
  EV_MISSION_PATH,
  '/wholesale',
  '/service',
  '/warranty-service-help',
  '/finance',
  '/finance-terms',
  '/offers',
  '/gallery',
  CUSTOMER_HANDOVER_PAGE.path,
  '/sales-terms',
  '/compare',
  '/accessories',
  '/terms',
  '/privacy',
  '/social',
  '/ad-landing',
];

function htmlPath(route) {
  if (route === '/') return join(DIST, 'index.html');
  return join(DIST, route.slice(1), 'index.html');
}

let fail = 0;
const log = (msg) => console.log(msg);

for (const route of routes) {
  const p = htmlPath(route);
  if (!existsSync(p)) {
    log(`FAIL missing ${route}`);
    fail += 1;
    continue;
  }
  const html = readFileSync(p, 'utf8');
  const issues = [];
  if (!/<title>[^<]+<\/title>/i.test(html)) issues.push('no-title');
  const titleText = (html.match(/<title>([^<]+)<\/title>/i) || [])[1] || '';
  if (titleText && (/\uFFFD/.test(titleText) || /[\u2010-\u2015]/.test(titleText))) {
    issues.push('title-encoding');
  }
  if (!/name=["']description["']/i.test(html)) issues.push('no-description');
  if (
    !/rel=["']canonical["']/i.test(html) &&
    route !== '/ad-landing'
  ) {
    issues.push('no-canonical');
  }
  if (
    route === '/ad-landing' &&
    !/noindex/i.test(html)
  ) {
    issues.push('missing-noindex');
  }
  if (route === '/' && !html.includes('24.116865')) issues.push('stale-geo');
  if (route === '/' && !html.includes('LocalBusiness')) issues.push('missing-localbusiness');
  if (route === '/' && !html.includes('hasMap')) issues.push('missing-hasMap');
  if (route === '/' && !html.includes('openingHoursSpecification') && !html.includes('OpeningHoursSpecification')) {
    issues.push('missing-hours');
  }
  if (route === '/') {
    if (/are stocked for quick test rides|stocks Activa, Zoom|stocks low-speed battery scooties/i.test(html)) {
      issues.push('unconditional-model-availability-copy');
    }
    if (!/confirm your preferred model is available before coming/i.test(html)) {
      issues.push('home-missing-model-availability-guidance');
    }
    const blocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    const valid = blocks.some((m) => {
      try {
        const parsed = JSON.parse(m[1]);
        const nodes = Array.isArray(parsed) ? parsed : [parsed];
        return nodes.some((n) => n && n['@type'] && n.name && (n.url || n['@id']));
      } catch {
        return false;
      }
    });
    if (!valid) issues.push('jsonld-incomplete');
    const homeLd = blocks.map((m) => m[1]).join('\n');
    if (homeLd.includes('"aggregateRating"') || homeLd.includes('"reviewBody"')) {
      issues.push('homepage-must-not-embed-reviews');
    }
    if (homeLd.includes('hasOfferCatalog') || homeLd.includes('gt-90') || homeLd.includes('dubble-light')) {
      issues.push('homepage-must-not-embed-product-offers');
    }
  }
  if (route === '/community' && !/Our Community/i.test(html)) issues.push('missing-community-copy');
  if (route === '/contact' && !html.includes('LocalBusiness')) issues.push('missing-localbusiness');
  if (issues.length) {
    log(`FAIL ${route}: ${issues.join(', ')}`);
    fail += 1;
  } else {
    log(`OK ${route}`);
  }
}

const sm = readFileSync('public/sitemap.xml', 'utf8');
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
log(`sitemap urls: ${locs.length}`);
if (new Set(locs).size !== locs.length) {
  log('FAIL sitemap contains duplicate canonical URLs');
  fail += 1;
}
if (/<lastmod>/.test(sm)) {
  log('FAIL sitemap has lastmod values without a source-of-truth content timestamp');
  fail += 1;
}
if (locs.length < 30) {
  log('FAIL sitemap too small');
  fail += 1;
}
if (!locs.some((u) => u.includes('/guides'))) {
  log('FAIL sitemap missing guides');
  fail += 1;
}
for (const route of ['/gallery', '/sales-terms']) {
  if (!locs.some((url) => new URL(url).pathname === route)) {
    log(`FAIL sitemap missing ${route}`);
    fail += 1;
  }
}
if (!locs.some((u) => u.includes('electric-scooters-kandi'))) {
  log('FAIL sitemap missing location pages');
  fail += 1;
}

const notFound = join(DIST, '404.html');
if (!existsSync(notFound) || !/noindex/i.test(readFileSync(notFound, 'utf8'))) {
  log('FAIL missing 404.html with noindex');
  fail += 1;
} else {
  log('OK 404.html');
}

const appShellPath = join(DIST, 'app-shell.html');
const appShell = existsSync(appShellPath) ? readFileSync(appShellPath, 'utf8') : '';
if (!/<div id="root"><\/div>/.test(appShell)
  || /id="seo-static"/.test(appShell)
  || !/<meta name="robots" content="noindex,nofollow"/.test(appShell)
  || !/<script type="module"[^>]+src="[^"]+\.js"/.test(appShell)
  || !/<noscript>/.test(appShell)) {
  log('FAIL isolated app shell must stay empty, noindex and bootable');
  fail += 1;
}
const { rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8'));
for (const source of ['/admin', '/admin/(.*)', '/accessories/:id']) {
  if (!rewrites.some((rule) => rule.source === source && rule.destination === '/app-shell.html')) {
    log(`FAIL ${source} should use the empty app shell when no static page exists`);
    fail += 1;
  }
}
if (!rewrites.some((rule) => rule.source === '/scooters/:id' && rule.destination === '/api/scooter-route?slug=:id')) {
  log('FAIL missing model paths must use the catalog-aware fallback');
  fail += 1;
}
for (const route of ['/', '/accessories', '/scooters', '/contact']) {
  const html = readFileSync(htmlPath(route), 'utf8');
  if (!html.includes('<div id="seo-static">')
    || !/@media\s*\(\s*scripting\s*:\s*enabled\s*\)/.test(html)
    || /<div id="seo-static"[^>]*(?:clip-path|width:1px)/.test(html)
    || /aria-label="Call or WhatsApp the showroom"/.test(html)) {
    log(`FAIL ${route} lacks readable, dock-free public fallback`);
    fail += 1;
  }
}

const robots = readFileSync('public/robots.txt', 'utf8');
for (const needle of ['Disallow: /admin', 'Disallow: /ad-landing', 'Sitemap:']) {
  if (!robots.includes(needle)) {
    log(`FAIL robots missing ${needle}`);
    fail += 1;
  }
}

for (const [route, chunk] of [['/', 'Home'], ['/contact', 'Contact'], ['/finance', 'Finance'], ['/scooters', 'Scooters']]) {
  const html = readFileSync(htmlPath(route), 'utf8');
  const tags = [...html.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)" data-bph-route-preload>/g)];
  if (tags.length !== 1 || !tags[0][1].startsWith(`/assets/${chunk}-`) || !existsSync(join(DIST, tags[0][1]))) {
    log(`FAIL ${route} does not preload exactly its own public route asset`);
    fail += 1;
  }
}
if (appShell.includes('data-bph-route-preload')) {
  log('FAIL admin/shared shell should not preload a public page');
  fail += 1;
}

const homeHtml = readFileSync(join(DIST, 'index.html'), 'utf8');
const guideHtml = readFileSync(htmlPath(PRICE_COMPARISON.path), 'utf8');
const guideSitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const guidePath = PRICE_COMPARISON.path;
if (!guideHtml.includes('data-seo-prerender="true"')
  || !guideHtml.includes(PRICE_COMPARISON.dateISO)
  || !PRICE_EXAMPLES.every((example) => guideHtml.includes(example.source))
  || !guideHtml.includes('Not a West Bengal dealer quote')
  || !guideSitemap.includes(`<loc>https://biswajitpowerhub.in${guidePath}</loc>`)
  || !homeHtml.match(/<footer[\s\S]*?electric-scooter-price-comparison-berhampore[\s\S]*?<\/footer>/)) {
  log('FAIL price comparison must be readable without JavaScript, sourced, in the sitemap, and linked in the footer');
  fail += 1;
}
const handoverPage = readFileSync(htmlPath(CUSTOMER_HANDOVER_PAGE.path), 'utf8');
if (!handoverPage.includes('data-seo-prerender="true"')
  || !handoverPage.includes(CUSTOMER_HANDOVER_PAGE.title)
  || !homeHtml.match(/<footer[\s\S]*?customer-handovers[\s\S]*?<\/footer>/)
  || !guideSitemap.includes(`<loc>https://biswajitpowerhub.in${CUSTOMER_HANDOVER_PAGE.path}</loc>`)) {
  log('FAIL customer handovers page must have a crawlable page, footer link, and sitemap entry');
  fail += 1;
}
const verificationTags = [...homeHtml.matchAll(/<meta\s+name="google-site-verification"\s+content="[^"]+"\s*\/?\s*>/gi)];
if (verificationTags.length !== 1) {
  log(`FAIL homepage must contain exactly one Google verification tag; found ${verificationTags.length}`);
  fail += 1;
}
if (/742149/.test(homeHtml)) {
  log('FAIL homepage HTML contains the superseded showroom PIN');
  fail += 1;
}
if (/AggregateRating/.test(homeHtml)) {
  log('FAIL homepage must not publish self-serving business review rating schema');
  fail += 1;
}
const communityHtmlPath = join(DIST, 'community', 'index.html');
if (existsSync(communityHtmlPath) && /Subhankar D\.|Riya S\., Berhampore|AggregateRating/.test(readFileSync(communityHtmlPath, 'utf8'))) {
  log('FAIL community prerender contains old seed testimonials or business review rating schema');
  fail += 1;
}

const siteSrc = readFileSync('src/config/site.js', 'utf8');
if (!siteSrc.includes('encodeURIComponent(message)') || siteSrc.includes('encodeURICommand')) {
  log('FAIL whatsappCustomerUrl encode helper broken');
  fail += 1;
} else {
  log('OK whatsappCustomerUrl');
}
if (!siteSrc.includes('BISWAJIT%20POWER%20HUB') && !siteSrc.includes('!2sBISWAJIT')) {
  log('FAIL maps embed missing shop name');
  fail += 1;
} else {
  log('OK maps named embed');
}
if (!siteSrc.includes("latitude: '24.116865'")) {
  log('FAIL geo coords in site.js');
  fail += 1;
} else {
  log('OK geo coords');
}

for (const route of ['/', '/scooters', '/no-licence-electric-scooters-west-bengal']) {
  const raw = readFileSync(htmlPath(route), 'utf8');
  if (raw.includes('✓ No Licence Required') || raw.includes('You can ride them legally without any paperwork.')
    || (route === '/no-licence-electric-scooters-west-bengal' && (!raw.includes(LICENCE_GUIDE_DESCRIPTION) || !raw.includes(LICENCE_ANSWER_EN)))
    || (route === '/' && !raw.includes(LICENCE_ANSWER_EN))) {
    console.error(`FAIL: unsupported exemption claim or missing cautious FAQ copy in ${route}`);
    fail += 1;
  }
}

// Follow only real anchors in generated fallback HTML. Sitemap and JSON-LD
// discover URLs too, but neither is a usable navigation path without JS.
const buildSitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const crawlOrigin = 'https://biswajitpowerhub.in';
const crawlTargets = new Set(
  [...buildSitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(([, loc]) => new URL(loc).pathname),
);
// Keep the universal crawler policy simple: public pages are open to search
// crawlers (including AI search); internal paths remain excluded.
const robotPolicy = robots.split(/\r?\n/).map((line) => line.split('#')[0].trim()).filter(Boolean);
const agents = robotPolicy.filter((line) => /^user-agent:/i.test(line)).map((line) => line.split(':')[1].trim());
const exclusions = robotPolicy.filter((line) => /^disallow:/i.test(line)).map((line) => line.slice('Disallow:'.length).trim()).filter(Boolean);
if (agents.length !== 1 || agents[0] !== '*' || !robotPolicy.includes(`Sitemap: ${crawlOrigin}/sitemap.xml`)) {
  log('FAIL crawler policy must apply the same public access rules to all crawlers and advertise the production sitemap');
  fail += 1;
}
if (!crawlTargets.has(EV_MISSION_PATH)) {
  log('FAIL Switch to EV mission page is missing from the sitemap');
  fail += 1;
}
if (!crawlTargets.has(EXCHANGE_PATH)) {
  log('FAIL exchange page is missing from the sitemap');
  fail += 1;
}
for (const path of crawlTargets) {
  if (!existsSync(htmlPath(path))) continue;
  const html = readFileSync(htmlPath(path), 'utf8');
  const canonical = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/gi)];
  const robotsMeta = [...html.matchAll(/<meta\s+name="(?:robots|googlebot|bingbot)"\s+content="([^"]+)"/gi)];
  if (exclusions.some((prefix) => path.startsWith(prefix))
    || canonical.length !== 1 || canonical[0][1] !== crawlOrigin + path
    || robotsMeta.some(([, directives]) => /\b(?:none|noindex|nofollow|nosnippet)\b/i.test(directives))) {
    log(`FAIL sitemap route blocked or not self-canonical: ${path}`);
    fail += 1;
  }
  const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim();
  if (!description || /^(?:undefined|null|&nbsp;|—|-)$/i.test(description)) {
    log(`FAIL missing meaningful sitemap page description: ${path}`);
    fail += 1;
  }
}
const reached = new Set();
const remaining = ['/'];
while (remaining.length) {
  const route = remaining.pop();
  if (reached.has(route) || !existsSync(htmlPath(route))) continue;
  const html = readFileSync(htmlPath(route), 'utf8');
  const fallbackStart = html.indexOf('<div id="seo-static">');
  if (fallbackStart === -1) continue;
  reached.add(route);
  const fallback = html.slice(fallbackStart, html.indexOf('</footer>', fallbackStart) + '</footer>'.length);
  for (const [, href] of fallback.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    const target = new URL(href, crawlOrigin + route);
    if (target.origin !== crawlOrigin) continue;
    if (crawlTargets.has(target.pathname) && !reached.has(target.pathname)) remaining.push(target.pathname);
  }
}
const unreachable = [...crawlTargets].filter((p) => !reached.has(p));
if (unreachable.length) {
  log(`FAIL HTML links from Home cannot reach: ${unreachable.join(', ')}`);
  fail += 1;
} else {
  log(`OK all ${crawlTargets.size} sitemap pages reachable via fallback HTML links from Home`);
}

if (fail) {
  console.error(`\nQA failed: ${fail} issue(s)`);
  process.exit(1);
}
console.log('\nALL_CHECKS_PASSED');
