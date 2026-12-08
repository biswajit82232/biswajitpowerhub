/**
 * Puppeteer-free SEO prerender fallback.
 * Copies dist/index.html into route folders and injects unique title/meta/canonical/JSON-LD/noscript.
 * Runs after vite build (+ optional puppeteer prerender). Safe to overwrite route HTML.
 *
 * Only ROUTES below get indexable SEO HTML. Extra Supabase catalog URLs get noindex stubs
 * so crawlers never see the homepage shell as duplicate content.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { isAccessoryIndexable, isScooterIndexable } from '../src/data/seoReady.js';
import { PRICE_COMPARISON, PRICE_EXAMPLES, PRICE_CHECKLIST, priceGap } from '../src/data/priceComparison.js';
import { SCOOTERS } from '../src/data/scooters.js';
import { SERVICE_LOCATIONS } from '../src/data/locations.js';
import { BLOG_POSTS } from '../src/data/blogPosts.js';
import { ACCESSORIES } from '../src/data/accessories.js';
import { SHOWROOM_PIN } from '../src/config/businessFacts.js';
import { GOOGLE_SITE_VERIFICATION } from '../src/config/businessFacts.js';
import { normalizeScooterBatteryConfig, normalizeUniversalPacks, resolveVariantsFromCatalog, setUniversalBatteryState } from '../src/lib/universalBatteryPacks.js';
import { quotePrice, saleForScooter } from '../src/lib/salePrice.js';
import { filterCurrentOffers } from '../src/lib/offerValidity.js';
import { resolveVerifiedListPrices } from '../src/lib/verifiedPricing.js';
import { loadEnv } from './load-env.mjs';
import { addPublicRoutePreload, stripPublicRoutePreloads } from './public-route-preloads.mjs';
import { getComponentTotals, normalizeComponentPricing } from '../src/lib/componentPricing.js';
import { publishedCatalogToScooters } from '../src/lib/catalogWorkspace.js';
import { LICENCE_ANSWER_EN, LICENCE_GUIDE_DESCRIPTION } from '../src/lib/catalogLicence.js';
import { HERO_IMAGE, heroImageSources } from '../src/lib/imageCdn.js';

const loadedEnv = loadEnv();
for (const [k, v] of Object.entries(loadedEnv)) {
  if (process.env[k] == null && v != null) process.env[k] = v;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');
const BASE = (process.env.VITE_SITE_URL || 'https://biswajitpowerhub.in').replace(/\/$/, '');
const GSC_VERIFICATION = (
  process.env.VITE_GOOGLE_SITE_VERIFICATION ||
  process.env.VITE_GSC_VERIFICATION ||
  GOOGLE_SITE_VERIFICATION
).trim();
const CATALOG = Object.fromEntries(SCOOTERS.map((s) => [s.id, s]));

const SCOOTER_SEO_META = {
  activa: {
    title: 'Activa Electric Scooter Berhampore — Price & Test Ride',
    name: 'Activa Electric Scooter',
    h1: 'Activa Electric Scooter in Berhampore — Price, Features & Test Ride',
  },
  'single-light': {
    title: 'Single Light Electric Scooter Berhampore — Price',
    name: 'Single Light Electric Scooter',
    h1: 'Single Light Electric Scooter in Berhampore — Price, Features & Test Ride',
  },
  'double-light': {
    title: 'Double Light Electric Scooter Berhampore — Price',
    name: 'Double Light Electric Scooter',
    h1: 'Double Light Electric Scooter in Berhampore — Price, Features & Test Ride',
  },
  zoom: {
    title: 'Zoom Electric Scooter Berhampore — Price & Test Ride',
    name: 'Zoom Electric Scooter',
    h1: 'Zoom Electric Scooter in Berhampore — Price, Features & Test Ride',
  },
};

function formatINR(value) {
  if (value == null || !Number.isFinite(Number(value))) return null;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(Number(value));
}

function listStartingPriceOf(scooter) {
  const prices = resolveVerifiedListPrices(scooter);
  return prices.length ? Math.min(...prices) : null;
}

function quotedPriceOf(scooter, price, offers = []) {
  if (!(Number(price) > 0)) return null;
  const anchor = listStartingPriceOf(scooter) || Number(price);
  const sale = saleForScooter(scooter?.id, offers, price, anchor);
  const quote = quotePrice(price, sale, { anchorList: anchor, scooterId: scooter?.id });
  return Number.isFinite(Number(quote.sale)) && Number(quote.sale) > 0 ? Number(quote.sale) : Number(price);
}

function startingPriceOf(scooter, offers = []) {
  const list = listStartingPriceOf(scooter);
  return list == null ? null : quotedPriceOf(scooter, list, offers);
}

/** Merge seed scooters with live Supabase enrichment (admin inventory). */
function mergeCatalog(enrichment = {}, { packs = [], scooterConfig = {}, componentPricing } = {}) {
  const publishedCatalog = Object.values(enrichment).some((scooter) => scooter?.publishedCatalog === true);
  if (publishedCatalog) {
    return Object.values(enrichment)
      .filter((scooter) => scooter?.publishedCatalog === true)
      .sort((a, b) => (a.stock === 'out_of_stock') - (b.stock === 'out_of_stock')
        || (startingPriceOf(a) ?? Number.MAX_SAFE_INTEGER) - (startingPriceOf(b) ?? Number.MAX_SAFE_INTEGER)
        || a.name.localeCompare(b.name));
  }
  const ids = new Set([...SCOOTERS.map((s) => s.id), ...Object.keys(enrichment)]);
  return [...ids].map((id) => {
    const seed = CATALOG[id] || {};
    const live = Object.hasOwn(enrichment, id) ? enrichment[id] : null;
    const base = { ...seed, ...live, id };
    const components = live ? getComponentTotals({ modelId: id, packs, scooterConfig, pricing: componentPricing }) : null;
    const componentPricingMode = Boolean(components?.enabled);
    // Keep raw prices here. One common quote step applies the active sale at render time.
    const catalogVariants = live && packs.length && !componentPricingMode
      ? resolveVariantsFromCatalog(base, packs, scooterConfig)
      : null;
    const variants = !live ? []
      : componentPricingMode ? (components.complete ? components.variants : [])
      :