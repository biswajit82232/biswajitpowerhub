/**
 * Puppeteer-free SEO prerender fallback.
 * Copies dist/index.html into route folders and injects unique title/meta/canonical/JSON-LD/noscript.
 * Runs after vite build (+ optional puppeteer prerender). Safe to overwrite route HTML.
 *
 * Only ROUTES below get indexable SEO HTML. Extra Supabase catalog URLs get noindex stubs
 * so crawlers never see the homepage shell as duplicate content.
 */
import { EV_MISSION_PATH, EV_MISSION_TITLE, EV_MISSION_DESCRIPTION, EV_MISSION_ART, EV_MISSION_SOURCES, evMissionCopy } from '../src/data/evMission.js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { isAccessoryIndexable, isScooterIndexable } from '../src/data/seoReady.js';
import { EXCHANGE_PATH, EXCHANGE_TITLE, EXCHANGE_DESCRIPTION, exchangeCopy } from '../src/data/exchangePage.js';
import { FINANCE_TERMS_PATH, FINANCE_TERMS_TITLE, FINANCE_TERMS_DESCRIPTION, FINANCE_TERMS_SECTIONS } from '../src/data/financeTerms.js';
import { CUSTOMER_HANDOVER_PAGE } from '../src/data/customerHandoverPage.js';
import { PRICE_COMPARISON, PRICE_EXAMPLES, PRICE_CHECKLIST, priceGap } from '../src/data/priceComparison.js';
import { SCOOTERS } from '../src/data/scooters.js';
import { SERVICE_LOCATIONS, showroomDirectionsFrom } from '../src/data/locations.js';
import { BLOG_POSTS } from '../src/data/blogPosts.js';
import { ACCESSORIES } from '../src/data/accessories.js';
import { SHOWROOM_PIN } from '../src/config/businessFacts.js';
import { GOOGLE_SITE_VERIFICATION } from '../src/config/businessFacts.js';
import { normalizeScooterBatteryConfig, normalizeUniversalPacks, resolveVariantsFromCatalog, setUniversalBatteryState } from '../src/lib/universalBatteryPacks.js';
import { quotePrice, saleForScooter } from '../src/lib/salePrice.js';
import { filterCurrentOffers } from '../src/lib/offerValidity.js';
import { selectableBundlePacks } from '../src/lib/bundlePresentation.js';
import { resolveVerifiedListPrices } from '../src/lib/verifiedPricing.js';
import { loadEnv } from './load-env.mjs';
import { addPublicRoutePreload, stripPublicRoutePreloads } from './public-route-preloads.mjs';
import { getComponentTotals, normalizeComponentPricing } from '../src/lib/componentPricing.js';
import { publishedCatalogToScooters } from '../src/lib/catalogWorkspace.js';
import { LICENCE_ANSWER_EN, LICENCE_GUIDE_DESCRIPTION, isUnverifiedExemptionCopy } from '../src/lib/catalogLicence.js';
import { HERO_IMAGE, heroImageSources } from '../src/lib/imageCdn.js';
import { publishedScooterDescription } from '../src/lib/publishedScooterDescription.js';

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

function stockOf(scooter) {
  return scooter?.stock_status || scooter?.stock;
}

function availableQuotes(scooter, offers = []) {
  const stock = stockOf(scooter);
  if (!['in_stock', 'low_stock'].includes(stock)) return [];
  if (!scooter.variants?.length) {
    const list = listStartingPriceOf(scooter);
    return list == null ? [] : [{ price: quotedPriceOf(scooter, list, offers) }];
  }
  const packs = selectableBundlePacks({ ...scooter, stock, variants: scooter.variants });
  if (!resolveVerifiedListPrices({ variants: packs, componentPricingMode: true }).length) return [];
  return packs.map((pack) => ({ name: pack.name, price: quotedPriceOf(scooter, pack.price, offers) }))
    .sort((a, b) => a.price - b.price);
}

function startingPriceOf(scooter, offers = []) {
  return availableQuotes(scooter, offers)[0]?.price ?? null;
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
      : packs.length ? (Array.isArray(catalogVariants) ? catalogVariants : [])
      : (Array.isArray(live.variants) ? live.variants : []);
    return {
      ...base,
      id,
      name: live?.name || seed.name || humanizeId(id),
      // Never publish a seeded/demo price in prerendered production HTML.
      price: componentPricingMode ? null : (live?.price ?? null),
      stock: live?.stock_status || live?.stock || null,
      componentPricingMode,
      variants,
      description: live?.description || seed.description || '',
    };
  }).sort((a, b) => (stockOf(a) === 'out_of_stock') - (stockOf(b) === 'out_of_stock')
    || (startingPriceOf(a) ?? Infinity) - (startingPriceOf(b) ?? Infinity)
    || a.name.localeCompare(b.name));
}

function catalogFromPrice(catalog, offers = []) {
  const prices = catalog.map((scooter) => startingPriceOf(scooter, offers)).filter((n) => n != null);
  if (!prices.length) return null;
  return formatINR(Math.min(...prices));
}

function priceListPhrase(catalog, offers = []) {
  return catalog
    .map((s) => {
      const p = formatINR(startingPriceOf(s, offers));
      return p ? `${s.name} from ${p}` : '';
    })
    .filter(Boolean)
    .join(', ');
}

function buildScooterSeo(id, catalog, offers = []) {
  const scooter = catalog.find((s) => s.id === id) || CATALOG[id] || {};
  const meta = scooter.publishedCatalog ? {} : (SCOOTER_SEO_META[id] || {});
  const price = formatINR(startingPriceOf(scooter, offers));
  const short = (scooter.name || meta.name || 'Scooter').replace(/\s*Electric Scooter$/i, '');
  return {
    title: meta.title || `${short} Electric Scooter Berhampore — Price & Test Ride`,
    description: stockOf(scooter) === 'out_of_stock'
      ? `${short} is currently out of stock at Biswajit Power Hub. Ask our Berhampore showroom about alternatives.`
      : `Find ${short} at Biswajit Power Hub, Chunakhali, Berhampore.${price ? ` From ${price}.` : ''} Book test ride. Call the showroom.`,
    name: meta.name || `${short} Electric Scooter`,
    h1: meta.h1 || `${short} Electric Scooter in Berhampore — Price, Features & Test Ride`,
  };
}

function skuFor(id) {
  return `BPH-${String(id).toUpperCase().replace(/-/g, '_')}`;
}

function ratingForScooter(reviews, displayName) {
  const matched = (reviews || []).filter(
    (r) => Number(r.rating) > 0 && r.scooter?.toLowerCase() === displayName.toLowerCase(),
  );
  if (!matched.length) return null;
  const sum = matched.reduce((a, r) => a + Number(r.rating || 0), 0);
  return {
    '@type': 'AggregateRating',
    ratingValue: (sum / matched.length).toFixed(1),
    bestRating: '5',
    worstRating: '1',
    reviewCount: String(matched.length),
  };
}

function reviewsForScooter(reviews, displayName, limit = 5) {
  const matched = (reviews || [])
    .filter((r) => Number(r.rating) > 0 && r.scooter?.toLowerCase() === displayName.toLowerCase())
    .slice(0, limit);
  if (!matched.length) return null;
  return matched.map((r) => ({
    '@type': 'Review',
    author: { '@type': 'Person', name: r.name },
    ...(r.created_at ? { datePublished: r.created_at } : {}),
    reviewRating: {
      '@type': 'Rating',
      ratingValue: String(r.rating),
      bestRating: '5',
      worstRating: '1',
    },
    reviewBody: r.review,
  }));
}

function buildRoutes(catalog, offers = []) {
  const fromPrice = catalogFromPrice(catalog, offers);
  const fromBit = fromPrice ? ` From ${fromPrice}.` : '';
  const pricesPhrase = priceListPhrase(catalog, offers);
  const publishedCatalog = catalog.some((scooter) => scooter.publishedCatalog === true);
  const modelNames = publishedCatalog
    ? catalog.map((scooter) => scooter.name).join(', ')
    : 'Activa, Zoom, Single Light and Double Light';

  return [
  {
    path: '/',
    title: 'Best Electric Scooter Dealer Berhampore | Biswajit Power Hub',
    description:
      `Biswajit Power Hub — best electric scooters in Berhampore, Murshidabad.${fromBit} Call the showroom for test ride at Chunakhali.`,
    h1: 'Biswajit Power Hub — Best Electric Scooter Dealer in Berhampore, Murshidabad',
    schema: 'local',
    crawlText:
      `Best electric scooters in Berhampore at Biswajit Power Hub, Chunakhali Bus Stand, Murshidabad. Current models: ${modelNames}.${fromBit} Ask about free test rides, EMI, and compatible battery options. Call the showroom.`,
  },
  {
    path: '/scooters',
    title: publishedCatalog ? 'Electric Scooter Models in Berhampore | Biswajit Power Hub' : 'Electric Scooters in Berhampore | Activa, Zoom & More',
    description:
      'Compare all low-speed electric scooters at Biswajit Power Hub. Confirm licence and registration requirements for your model. Test rides available at Chunakhali, Berhampore.',
    h1: 'Electric Scooters in Berhampore',
    schema: 'faq',
  },
  ...Object.keys(SCOOTER_SEO_META).filter((id) => !catalog.some((s) => s.publishedCatalog) || catalog.some((s) => s.id === id)).map((id) => {
    const seo = buildScooterSeo(id, catalog, offers);
    return {
      path: `/scooters/${id}`,
      title: seo.title,
      description: seo.description,
      h1: seo.h1 || seo.name,
      schema: 'product',
      productName: seo.name,
      productId: id,
    };
  }),
  ...catalog.filter((scooter) => !SCOOTER_SEO_META[scooter.id] && isScooterIndexable(scooter)).map((scooter) => ({
    path: `/scooters/${scooter.id}`,
    title: `${scooter.name} Electric Scooter in Berhampore | Biswajit Power Hub`,
    description: publishedScooterDescription(scooter),
    h1: `${scooter.name} at Biswajit Power Hub`,
    schema: 'product',
    productName: scooter.name,
    productId: scooter.id,
    crawlText: `${isUnverifiedExemptionCopy(scooter.description) ? '' : String(scooter.description ?? '').trim()} Ask the showroom to confirm the current battery package, price, range, and stock for this model.`,
  })),
  {
    path: '/best-electric-scooters-berhampore',
    title: 'Best Electric Scooters in Berhampore (2026) | Power Hub',
    description:
      `Compare the best electric scooters in Berhampore${fromPrice ? ` from ${fromPrice}` : ''}. Live showroom prices. Test ride at Chunakhali. Call the showroom.`,
    h1: 'Best Electric Scooters in Berhampore (2026) — Top Models Compared',
    schema: 'crumbs',
    crawlText:
      `Compare ${modelNames} at Biswajit Power Hub in Berhampore and Murshidabad. Check requirements for the exact model before riding.${fromBit} ${pricesPhrase ? `Current starting prices: ${pricesPhrase}.` : 'Ask our team for today’s model and battery-pack prices.'} Call or WhatsApp to confirm your preferred model before coming for a free walk-in test ride.`,
  },
  {
    path: '/low-budget-electric-scooters-berhampore',
    title: `Low Budget Electric Scooters Berhampore${fromPrice ? ` | From ${fromPrice}` : ''}`,
    description:
      `Affordable electric scooters in Berhampore${fromPrice ? ` from ${fromPrice}` : ''}. Low-speed electric scooters. EMI available. Visit Biswajit Power Hub, Chunakhali. Call the showroom.`,
    h1: `Low Budget Electric Scooters in Berhampore & Murshidabad${fromPrice ? ` — Starting ${fromPrice}` : ''}`,
    schema: 'crumbs',
    crawlText:
      `Looking for a value-focused electric scooter in Berhampore? ${pricesPhrase ? `Current starting prices: ${pricesPhrase}.` : 'Ask our team for today’s model and battery-pack prices.'} Ask about EMI options at our Murshidabad showroom near Chunakhali Bus Stand.`,
  },
  {
    path: '/no-licence-electric-scooters-west-bengal',
    title: 'Electric Scooter Licence & Registration Guide for West Bengal',
    description:
      LICENCE_GUIDE_DESCRIPTION,
    h1: 'Electric Scooter Licence & Registration Guide for West Bengal',
    schema: 'crumbs',
    crawlText:
      LICENCE_ANSWER_EN,
  },
  {
    path: '/battery-upgrade-berhampore',
    title: 'Electric Scooter Battery Upgrade in Berhampore | Extra Range',
    description:
      'Custom battery upgrades for electric scooters in Berhampore. Increase your range at Biswajit Power Hub, Chunakhali. Call the showroom.',
    h1: 'Electric Scooter Battery Upgrade in Berhampore — Extra Range',
    schema: 'crumbs',
    crawlText:
      'Need more range in Berhampore or Murshidabad? We fit custom higher-AH battery upgrades and stock genuine batteries, tyres, panels, and controllers. Bring your e-scooter to Chunakhali Bus Stand for a quote, or compare Lithium Pro options on Activa and Zoom before buying new.',
  },
  {
    path: '/test-ride-berhampore',
    title: 'Free Test Ride Electric Scooter in Berhampore | Book Today',
    description:
      'Free electric scooter test rides in Berhampore. No appointment needed at Biswajit Power Hub, Chunakhali. Call the showroom.',
    h1: 'Free Test Ride Electric Scooter in Berhampore — Book Today',
    schema: 'crumbs',
    crawlText:
      'Free supervised walk-in test rides are available at Biswajit Power Hub, Chunakhali Bus Stand, Berhampore. No appointment needed any day 9 AM to 8:30 PM. Check the exact model’s applicable requirements before riding and follow showroom staff instructions. Call or WhatsApp to confirm your preferred model is available before coming.',
  },
  {
    path: '/electric-scooter-near-me-berhampore',
    title: 'Electric Scooter Near Me Berhampore | Biswajit Power Hub',
    description:
      'Electric scooter near me in Berhampore? Visit Biswajit Power Hub at Chunakhali Bus Stand — low-speed options, free test ride, EMI. Call the showroom.',
    h1: 'Electric Scooter Near Me in Berhampore — Local Dealer at Chunakhali',
    schema: 'near-me',
    crawlText:
      'Looking for an electric scooter near me in Berhampore? Biswajit Power Hub is at Chunakhali Bus Stand, Nimtala. Free test rides, model-document guidance, EMI guidance. Call the showroom. Serving Murshidabad towns including Kandi, Jiaganj, Beldanga, Domkal and more.',
  },
  {
    path: '/battery-scooty-berhampore',
    title: `Battery Scooty in Berhampore | E-Scooty${fromPrice ? ` From ${fromPrice}` : ''}`,
    description:
      `Battery scooty / e-scooty showroom in Berhampore at Chunakhali Bus Stand${fromPrice ? ` — from ${fromPrice}` : ''}. Low-speed models, free test ride, EMI. Call the showroom.`,
    h1: `Battery Scooty in Berhampore — Local E-Scooty Showroom at Chunakhali${fromPrice ? ` (From ${fromPrice})` : ''}`,
    schema: 'crumbs',
    crawlText:
      `Searching battery scooty, e-scooty, or battery wali scooty near Berhampore? Compare ${modelNames} low-speed battery scooties at Biswajit Power Hub, Chunakhali Bus Stand.${fromBit} Call or WhatsApp to confirm your preferred model is available before coming for a free walk-in test ride. Check model documents before riding, EMI. Call the showroom. This is the buy-new page — battery upgrades for existing scooters are a separate service.`,
  },
  {
    path: '/areas-we-serve',
    title: 'Areas We Serve in Murshidabad | Biswajit Power Hub',
    description:
      'Biswajit Power Hub serves Berhampore, Cossimbazar, Lalbagh, Jiaganj, Kandi, Domkal, Lalgola and more. Visit Chunakhali showroom. Call the showroom.',
    h1: 'Areas We Serve — Murshidabad',
    schema: 'areas',
    crawlText:
      'One showroom in Berhampore serving Murshidabad: Berhampore, Cossimbazar, Murshidabad Lalbagh, Jiaganj, Azimganj, Raninagar, Beldanga, Nabagram, Hariharpara, Chaltia Gora Bazar, Daulatabad, Domkal, Lalgola, Kandi, Bhagawangola.',
  },

  {
    path: '/contact',
    title: 'Showroom Near Chunakhali, Berhampore | Biswajit Power Hub',
    description:
      'Electric scooter showroom near Chunakhali Bus Stand, Berhampore. Serving Murshidabad towns — free test ride. Call the showroom or WhatsApp us.',
    h1: 'Visit Our Showroom — Chunakhali, Berhampore | Biswajit Power Hub',
    schema: 'contact',
  },
  {
    path: '/community',
    title: 'Our Community — Biswajit Power Hub, Berhampore',
    description:
      'Join the Biswajit Power Hub community in Berhampore, Murshidabad. Rider stories, showroom tips, and experiences from Chunakhali customers.',
    h1: 'Our Community — Biswajit Power Hub, Berhampore',
    schema: 'community',
  },
  {
    path: '/about',
    title: 'About Biswajit Power Hub — EV Dealer, Berhampore',
    description:
      'Trusted electric scooter showroom in Berhampore, Murshidabad. Low-speed EVs, battery upgrades, test rides at Chunakhali Bus Stand.',
    h1: 'About Biswajit Power Hub — Trusted EV Dealer in Berhampore, Murshidabad',
    schema: 'crumbs',
  },
  {
    path: PRICE_COMPARISON.path,
    title: PRICE_COMPARISON.title,
    h1: PRICE_COMPARISON.heading,
    description: PRICE_COMPARISON.description,
  },
  { path: EV_MISSION_PATH, title: EV_MISSION_TITLE, description: EV_MISSION_DESCRIPTION, h1: 'Join the Save the Environment Mission: Switch to EV', schema: 'crumb', crawlText: evMissionCopy('en').intro },
  { path: EXCHANGE_PATH, title: EXCHANGE_TITLE, description: EXCHANGE_DESCRIPTION, h1: 'Petrol Bike & Scooty Exchange in Berhampore', schema: 'crumb', crawlText: exchangeCopy('en').intro },
  {
    path: '/wholesale',
    title: 'Electric Scooter, Battery & Parts Wholesale | Biswajit Power Hub',
    description: 'Enquire about wholesale electric scooters, batteries and spare parts at Biswajit Power Hub in Berhampore, Murshidabad. Contact the showroom for pricing and availability.',
    h1: 'Wholesale Enquiries',
    schema: 'crumbs',
  },
  {
    path: '/compare',
    title: 'Compare Electric Scooters | Biswajit Power Hub',
    description:
      'Compare electric scooter models side by side — price, range, battery options. Biswajit Power Hub, Berhampore.',
    h1: 'Compare Electric Scooters',
    schema: 'crumbs',
  },
  {
    path: '/service',
    title: 'Service & Battery Upgrades | Biswajit Power Hub',
    description:
      '3 free servicing, warranty support, and custom battery upgrades at Biswajit Power Hub, Chunakhali Bus Stand, Berhampore.',
    h1: 'Service & Battery Upgrades',
    schema: 'crumbs',
  },
  {
    path: '/service/battery',
    title: 'Book a Battery Warranty Check in Berhampore | Biswajit Power Hub',
    description: 'Request a warranty check for a battery bought at Biswajit Power Hub, Chunakhali. Ask about a compatible temporary battery while we inspect yours.',
    h1: 'Book a battery warranty check',
    schema: 'crumbs',
    crawlText: 'For batteries purchased from Biswajit Power Hub. Book a workshop check for issues such as reduced range, and bring your original invoice or proof of purchase. Booking ahead gives the team time to check availability of a compatible temporary battery during inspection. Your appointment, any temporary battery and warranty eligibility are not guaranteed by this request.',
  },
  {
    path: '/warranty-service-help',
    title: 'Warranty & Service Help | Biswajit Power Hub',
    description: 'What to bring and where to start for manufacturer warranty claims or scooter service at Biswajit Power Hub, Berhampore.',
    h1: 'Warranty & Service Help',
    schema: 'crumbs',
    crawlText: 'Manufacturer warranties follow the manufacturer’s terms, and claims are handled by the manufacturer or an authorised service centre. Biswajit Power Hub can guide you through the process. Bring your original purchase invoice, scooter model information, and a short description of the issue. Do not upload your invoice. Use the Service booking form for service or repair. See Sales Terms & Warranty or contact the showroom.',
  },
  { path: FINANCE_TERMS_PATH, title: FINANCE_TERMS_TITLE, description: FINANCE_TERMS_DESCRIPTION, h1: 'Finance & EMI Terms', schema: 'crumbs' },
  {
    path: '/finance',
    title: 'Finance & EMI | Biswajit Power Hub Berhampore',
    description:
      'Easy EMI and finance options for electric scooters at Biswajit Power Hub, Berhampore. Calculate savings vs petrol.',
    h1: 'Finance & EMI Options',
    schema: 'crumbs',
  },
  {
    path: '/offers',
    title: 'Offers & Promotions | Biswajit Power Hub Berhampore',
    description:
      'Current offers and deals on electric scooters at Biswajit Power Hub, Chunakhali, Berhampore.',
    h1: 'Offers & Promotions',
    schema: 'crumbs',
  },
  {
    path: CUSTOMER_HANDOVER_PAGE.path,
    title: CUSTOMER_HANDOVER_PAGE.title,
    description: CUSTOMER_HANDOVER_PAGE.description,
    h1: 'Customer Handovers',
    crawlText: 'Customer scooter delivery photos from Biswajit Power Hub, Chunakhali, Berhampore. Only published handovers are shown, with the most recent posts first.',
    schema: 'crumbs',
  },
  {
    path: '/gallery',
    title: 'Showroom Photos | Biswajit Power Hub Berhampore',
    description: 'Real showroom photos from Biswajit Power Hub at Chunakhali Bus Stand, Berhampore.',
    h1: 'Showroom Gallery',
    schema: 'crumbs',
  },
  {
    path: '/sales-terms',
    title: 'Sales Terms & Warranty | Biswajit Power Hub',
    description: 'Bilingual sale-specific terms for electric scooters and batteries purchased from Biswajit Power Hub, Berhampore.',
    h1: 'Sales Terms & Conditions',
    schema: 'crumbs',
  },
  {
    path: '/accessories',
    title: 'Spare Parts & Accessories | Biswajit Power Hub',
    description:
      'Genuine spare parts and body panels for electric scooters — batteries, tyres, panels, mirrors, and more.',
    h1: 'Spare Parts & Accessories',
    schema: 'crumbs',
  },
  {
    path: '/terms',
    title: 'Terms & Conditions | Biswajit Power Hub',
    description: 'Terms of service for Biswajit Power Hub electric scooter dealership in Berhampore, West Bengal.',
    h1: 'Terms & Conditions',
    schema: 'crumbs',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy | Biswajit Power Hub',
    description: 'Privacy policy for Biswajit Power Hub website. How we handle your data at our Berhampore showroom.',
    h1: 'Privacy Policy',
    schema: 'crumbs',
  },
  {
    path: '/social',
    title: 'Social | Biswajit Power Hub Berhampore',
    description:
      'Follow Biswajit Power Hub on Instagram, Facebook, WhatsApp, and Google. Showroom at Chunakhali Bus Stand, Berhampore.',
    h1: 'Social',
    schema: 'crumbs',
    crawlText:
      'Follow Biswajit Power Hub on Instagram @biswajitpowerhub, Facebook, WhatsApp, and Google Maps. Recent Facebook posts and photos from the showroom page. Showroom at Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad.',
  },
  ...SERVICE_LOCATIONS.map((loc) => ({
    path: loc.path,
    title: loc.title,
    description: loc.description,
    h1: loc.h1,
    schema: 'location',
    locationName: loc.name,
    locationFaqs: loc.faqs || [],
    crawlText: `${loc.intro} ${loc.highlights.join(' ')} Showroom: Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad. Call the showroom.`,
  })),
  {
    path: '/guides',
    title: 'EV Guides for Berhampore & Murshidabad | Power Hub',
    description:
      'Guides for Murshidabad EV buyers: no-licence rules, electric vs petrol cost, battery upgrades, EMI tips, and first-time buyer checklist.',
    h1: 'Electric Scooter Guides — Berhampore & Murshidabad',
    schema: 'crumbs',
    crawlText:
      'Practical electric scooter guides for Berhampore and Murshidabad riders from Biswajit Power Hub — no-licence rules, running cost, battery upgrades, EMI, and first-time buyer tips.',
  },
  ...BLOG_POSTS.map((post) => ({
    path: post.path,
    title: `${post.title} | Biswajit Power Hub`,
    description: post.description,
    h1: post.h1,
    schema: 'crumbs',
    crawlText: `${post.intro} ${post.sections.map((s) => `${s.h2}. ${s.p}`).join(' ')}`,
  })),
  {
    path: '/ad-landing',
    title: 'Low-Speed Electric Scooters in Berhampore — Test Ride',
    description:
      'Low-speed electric scooters in Berhampore. Test ride at Biswajit Power Hub, Chunakhali. Call the showroom.',
    h1: 'Low-Speed Electric Scooters in Berhampore — Test Ride',
    schema: 'none',
    noindex: true,
  },
  ];
}

function humanizeId(id) {
  return String(id)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function fetchCatalogRows(table, select = 'id,name', fallback = []) {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return fallback;

  try {
    const res = await fetch(`${url}/rest/v1/${table}?select=${encodeURIComponent(select)}&order=name.asc`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    return Array.isArray(rows) ? rows : fallback;
  } catch (e) {
    console.warn(`[fallback-prerender] Supabase ${table} fetch failed:`, e.message);
    return fallback;
  }
}

/** Live catalog images/prices keyed by scooter id (Supabase when available). */
async function fetchScooterEnrichment() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (url && key) {
    const response = await fetch(`${url}/rest/v1/catalog_publications?select=id,version,payload&is_active=eq.true&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (response.ok) {
      const rows = await response.json();
      if (Array.isArray(rows) && rows.length) {
        const scooters = publishedCatalogToScooters(rows[0].payload);
        if (!scooters.length) throw new Error('[fallback-prerender] Active catalog publication is empty or invalid; refusing legacy or seed fallback.');
        return Object.fromEntries(scooters.map((scooter) => [scooter.id, scooter]));
      }
    } else {
      const body = await response.text();
      let errorCode = '';
      try { errorCode = JSON.parse(body)?.code || ''; } catch { /* non-JSON response */ }
      if (errorCode !== 'PGRST205' && errorCode !== '42P01' && response.status !== 404) {
        throw new Error(`[fallback-prerender] Active catalog could not be checked safely (HTTP ${response.status} ${errorCode}).`);
      }
    }
  }
  const rows = await fetchCatalogRows('scooters', 'id,name,price,images,variants,description,stock_status');
  const map = {};
  for (const row of rows) {
    if (!row?.id) continue;
    map[row.id] = row;
  }
  return map;
}

async function fetchPublicPriceSettings() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return { packs: [], scooterConfig: {} };
  try {
    const response = await fetch(`${url}/rest/v1/site_settings?select=content&id=eq.1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows) || (rows.length && (!rows[0]?.content || typeof rows[0].content !== 'object' || Array.isArray(rows[0].content)))) {
      throw new Error('Unexpected public settings response');
    }
    const content = rows[0]?.content || {};
    return {
      packs: normalizeUniversalPacks(content.batteryPacks),
      scooterConfig: normalizeScooterBatteryConfig(content.scooterBatteryConfig),
      componentPricing: normalizeComponentPricing(content.componentPricing),
    };
  } catch (error) {
    // A failed read is not proof that opt-in is disabled. Do not deploy old totals.
    throw new Error(`[fallback-prerender] component pricing settings unavailable; refusing to publish potentially stale totals: ${error.message}`);
  }
}

async function fetchCurrentSales() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const fields = 'id,kind,active,discount_percent,discount_mode,discount_amount,sale_prices,scooter_ids,price_technique,start_date,end_date,sort_order';
  try {
    const response = await fetch(`${url}/rest/v1/promotional_offers?select=${encodeURIComponent(fields)}&active=eq.true&order=sort_order.asc`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    const offers = Array.isArray(rows) ? rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      active: row.active === true,
      discountPercent: row.discount_percent,
      discountMode: row.discount_mode,
      discountAmount: row.discount_amount,
      salePrices: row.sale_prices,
      scooterIds: row.scooter_ids,
      priceTechnique: row.price_technique,
      startsOn: row.start_date || '',
      endsOn: row.end_date || '',
      sortOrder: row.sort_order || 0,
    })) : [];
    return filterCurrentOffers(offers);
  } catch (error) {
    console.warn('[fallback-prerender] active offers unavailable; using verified list prices:', error.message);
    return [];
  }
}

/** Public review schema includes only records returned by the live approved view. */
async function fetchApprovedReviewsForBuild() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const res = await fetch(
      `${url}/rest/v1/reviews?select=*&status=eq.approved&order=created_at.desc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    return Array.isArray(rows)
      ? rows.map((row) => ({
          id: row.id,
          name: row.name,
          rating: Number(row.rating),
          review: row.review,
          scooter: row.scooter,
          created_at: row.created_at,
        }))
      : [];
  } catch (e) {
    console.warn('[fallback-prerender] Supabase reviews fetch failed; omitting review claims:', e.message);
    return [];
  }
}

/** Live homepage hero URL for early LCP preload in static HTML. */
async function fetchHeroImageUrlForBuild() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const photosRes = await fetch(
      `${url}/rest/v1/site_settings?select=photos&id=eq.1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (photosRes.ok) {
      const rows = await photosRes.json();
      const hero = rows?.[0]?.photos?.hero?.url;
      if (typeof hero === 'string' && hero) return hero;
    }
  } catch (e) {
    console.warn('[fallback-prerender] site photos fetch failed:', e.message);
  }

  try {
    const finRes = await fetch(
      `${url}/rest/v1/finance_settings?select=hero_image_url&id=eq.1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (finRes.ok) {
      const rows = await finRes.json();
      const hero = rows?.[0]?.hero_image_url;
      if (typeof hero === 'string' && hero) return hero;
    }
  } catch (e) {
    console.warn('[fallback-prerender] finance hero fetch failed:', e.message);
  }

  return null;
}

/** Homepage preload and visible hero share the runtime's uncropped renditions. */
function heroResponsiveAttrs(sources, preload = false) {
  if (!sources.srcSet) return '';
  const prefix = preload ? 'image' : '';
  return ` ${prefix}srcset="${escapeHtml(sources.srcSet)}" ${prefix}sizes="${escapeHtml(sources.sizes)}"`;
}

function heroPreloadTags(heroUrl) {
  const sources = heroImageSources(heroUrl);
  if (!sources.href) return '';
  return `    <link rel="preload" as="image" href="${escapeHtml(sources.href)}"${heroResponsiveAttrs(sources, true)} fetchpriority="high" />\n`;
}

/** Early visible LCP image in static HTML (replaced when React mounts). */
function heroLcpImg(heroUrl) {
  const sources = heroImageSources(heroUrl);
  if (!sources.href) return '';
  return `<img src="${escapeHtml(sources.href)}"${heroResponsiveAttrs(sources)} width="${HERO_IMAGE.baseWidth}" height="${HERO_IMAGE.baseHeight}" alt="Biswajit Power Hub electric scooter showroom at Chunakhali Bus Stand Berhampore Murshidabad" fetchpriority="high" decoding="async" style="display:block;width:100%;height:auto;object-fit:contain;background:#e9f6fb" />`;
}

async function buildNoindexCatalogRoutes(scooters) {
  const liveAccessories = await fetchCatalogRows('accessories', 'id,name,description', null);
  const accessories = liveAccessories ?? ACCESSORIES;
  const routes = [];

  for (const row of scooters) {
    if (!row?.id || isScooterIndexable(row)) continue;
    const name = row.name || humanizeId(row.id);
    routes.push({
      path: `/scooters/${row.id}`,
      title: `${name} Electric Scooter | Biswajit Power Hub, Berhampore`,
      description: `${name} electric scooter details at Biswajit Power Hub, Berhampore. Contact the showroom for availability.`,
      h1: name,
      schema: 'none',
      noindex: true,
    });
  }

  // Use the same live-vs-fallback catalog as the sitemap and browser.
  for (const row of accessories) {
    if (!row?.id) continue;
    const name = row.name || humanizeId(row.id);
    const desc = String(row.description || '').trim();
    const indexable = isAccessoryIndexable(row);
    routes.push({
      path: `/accessories/${row.id}`,
      title: `${name} | Biswajit Power Hub`,
      description:
        desc ||
        `${name} spare parts and accessories at Biswajit Power Hub, Chunakhali, Berhampore. Call the showroom.`,
      h1: name,
      schema: indexable ? 'crumbs' : 'none',
      noindex: !indexable,
      crawlText: indexable
        ? `${name}. ${desc} Genuine EV spare parts at Biswajit Power Hub, Berhampore, Murshidabad.`
        : undefined,
    });
  }

  return routes;
}

function asciiMeta(s) {
  return String(s)
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(s) {
  return asciiMeta(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function canonicalFor(path) {
  return path === '/' ? `${BASE}/` : `${BASE}${path}`;
}

function breadcrumbSchema(path, title) {
  const parts = path === '/' ? [] : path.split('/').filter(Boolean);
  const items = [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/` }];
  let acc = '';
  parts.forEach((p, i) => {
    acc += `/${p}`;
    const name = i === parts.length - 1 ? title.split(/[—\-–|]/)[0].trim() : p;
    items.push({
      '@type': 'ListItem',
      position: i + 2,
      name: name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      item: `${BASE}${acc}`,
    });
  });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
}

function sellerRef() {
  return {
    '@type': 'LocalBusiness',
    name: 'Biswajit Power Hub',
    url: BASE,
    logo: `${BASE}/logo-512.png`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Chunakhali Bus Stand, Nimtala, Murshidabad',
      addressLocality: 'Berhampore',
      addressRegion: 'West Bengal',
      postalCode: SHOWROOM_PIN,
      addressCountry: 'IN',
    },
  };
}

function localBusinessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'MotorcycleDealer', 'Store', 'AutoDealer'],
    '@id': `${BASE}/#dealership`,
    name: 'Biswajit Power Hub',
    url: BASE,
    logo: `${BASE}/logo-512.png`,
    image: [`${BASE}/logo-512.png`, `${BASE}/og-image.png`],
    description:
      'Premium low-speed electric scooter dealer in Berhampore, West Bengal.',
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Chunakhali Bus Stand, Nimtala, Murshidabad',
      addressLocality: 'Berhampore',
      addressRegion: 'West Bengal',
      postalCode: SHOWROOM_PIN,
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: '24.116865', longitude: '88.2914134' },
    hasMap: 'https://maps.app.goo.gl/2SPHtdi1dhLUHHtb7',
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '09:00',
        closes: '20:30',
      },
    ],
    sameAs: [
      'https://www.instagram.com/biswajitpowerhub/',
      'https://www.facebook.com/p/Biswajit-Power-Hub-61583295660105/',
      'https://maps.app.goo.gl/2SPHtdi1dhLUHHtb7',
    ],
    areaServed: [
      'Berhampore',
      'Cossimbazar',
      'Murshidabad',
      'Lalbagh',
      'Jiaganj',
      'Azimganj',
      'Raninagar',
      'Beldanga',
      'Nabagram',
      'Hariharpara',
      'Chaltia',
      'Gora Bazar',
      'Daulatabad',
      'Domkal',
      'Lalgola',
      'Kandi',
      'Bhagawangola',
      'West Bengal',
    ],
  };
}

function faqFromItems(faqs) {
  if (!faqs?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

function webPageAboutDealership({ name, url, description, areaServed }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name,
    url,
    description,
    about: {
      '@type': 'LocalBusiness',
      '@id': `${BASE}/#dealership`,
      name: 'Biswajit Power Hub',
      url: BASE,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Chunakhali Bus Stand, Nimtala, Murshidabad',
        addressLocality: 'Berhampore',
        addressRegion: 'West Bengal',
        postalCode: SHOWROOM_PIN,
        addressCountry: 'IN',
      },
      geo: { '@type': 'GeoCoordinates', latitude: '24.116865', longitude: '88.2914134' },
      hasMap: 'https://maps.app.goo.gl/2SPHtdi1dhLUHHtb7',
      image: `${BASE}/logo-512.png`,
      areaServed: areaServed || ['Berhampore', 'Murshidabad', 'West Bengal'],
    },
  };
}

function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Biswajit Power Hub',
    url: BASE,
    logo: `${BASE}/logo-512.png`,
    sameAs: [
      'https://www.instagram.com/biswajitpowerhub/',
      'https://www.facebook.com/p/Biswajit-Power-Hub-61583295660105/',
      'https://maps.app.goo.gl/2SPHtdi1dhLUHHtb7',
    ],
  };
}

function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Biswajit Power Hub',
    url: BASE,
  };
}

function itemListSchema(catalog = SCOOTERS) {
  const publishedCatalog = (catalog || []).some((scooter) => scooter.publishedCatalog === true);
  const entries = publishedCatalog
    ? catalog.filter((scooter) => isScooterIndexable(scooter)).map((scooter) => ({ id: scooter.id, name: `${scooter.name} Electric Scooter` }))
    : [
        { id: 'activa', name: 'Activa Electric Scooter' },
        { id: 'zoom', name: 'Zoom Electric Scooter' },
        { id: 'single-light', name: 'Single Light Electric Scooter' },
        { id: 'double-light', name: 'Double Light Electric Scooter' },
      ];
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Electric Scooters at Biswajit Power Hub',
    itemListElement: entries.map((entry, index) => ({
      '@type': 'ListItem', position: index + 1, name: entry.name, url: `${BASE}/scooters/${entry.id}`,
    })),
  };
}

function productSchema(route, enrichment = {}, reviews = [], saleOffers = []) {
  const id = route.productId;
  const seed = CATALOG[id] || {};
  const live = enrichment[id] || {};
  const name = route.productName || live.name || seed.name || 'Electric Scooter';
  const shortName = (live.name || seed.name || name).replace(/\s*Electric Scooter$/i, '');
  // Prefer live Supabase catalog when available so admin price updates match schema.
  const low = startingPriceOf(live, saleOffers);
  const images = (live.publishedCatalog ? (Array.isArray(live.images) ? live.images : [])
    : (Array.isArray(live.images) ? live.images : seed.images || [])).filter(Boolean);
  const rating = ratingForScooter(reviews, shortName);
  const review = reviewsForScooter(reviews, shortName);
  const seller = sellerRef();

  const offers = low == null ? null : {
    '@type': 'Offer',
    url: canonicalFor(route.path),
    priceCurrency: 'INR',
    price: String(low),
    availability: 'https://schema.org/InStock',
    seller,
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    sku: skuFor(id),
    mpn: id,
    image: images.length ? images : [`${BASE}/og-image.png`],
    description:
      live.description || (live.publishedCatalog
        ? `Current ${name} model details and compatible battery prices. Call the showroom to confirm availability before visiting.`
        : seed.description || `Low-speed ${name} model at Biswajit Power Hub, Berhampore. Call or WhatsApp to confirm current availability before visiting.`),
    brand: { '@type': 'Brand', name: seed.brand || 'PowerHub' },
    ...(rating ? { aggregateRating: rating } : {}),
    ...(review ? { review } : {}),
    ...(offers ? { offers } : {}),
  };
}

function faqSchema(catalog = SCOOTERS, offers = []) {
  const fromPrice = catalogFromPrice(catalog, offers);
  const pricesPhrase = priceListPhrase(catalog, offers);
  const priceAnswer = fromPrice
    ? `At Biswajit Power Hub, electric scooters start from ${fromPrice}. Current starting prices: ${pricesPhrase}. EMI options are available — confirm today’s offer at the showroom.`
    : 'At Biswajit Power Hub, electric scooter prices depend on model and battery pack. Ask for today’s starting price and EMI at our Berhampore showroom.';

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Do I need a licence to ride your electric scooters?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: LICENCE_ANSWER_EN,
        },
      },
      {
        '@type': 'Question',
        name: 'What is the price of electric scooters in Berhampore?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: priceAnswer,
        },
      },
      {
        '@type': 'Question',
        name: 'What is the range per full charge?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Range varies by model and battery option. Check each scooter page for current figures, or ask at the showroom. We also offer custom battery upgrades at our Berhampore showroom for customers who need extended range.',
        },
      },
      {
        '@type': 'Question',
        name: 'Do you offer test rides in Berhampore?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes! Free test rides are available at our Chunakhali showroom in Berhampore, Murshidabad. No appointment is needed — visit us any day, 9 AM to 8:30 PM.',
        },
      },
      {
        '@type': 'Question',
        name: 'Do you provide EMI or financing?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, EMI and financing options are available on all models. Contact us on WhatsApp or visit our showroom for details.',
        },
      },
      {
        '@type': 'Question',
        name: 'Where is your showroom located?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `We are located at Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad — ${SHOWROOM_PIN}, West Bengal. We are right at the bus stand, easy to find from anywhere in Murshidabad district.`,
        },
      },
      {
        '@type': 'Question',
        name: 'Do you sell batteries and spare parts separately?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, we stock genuine spare parts including batteries, tyres, body panels, mirrors, and controllers. We also specialize in custom battery upgrades for extra range.',
        },
      },
    ],
  };
}

function schemasFor(route, enrichment = {}, reviews = [], saleOffers = []) {
  if (route.schema === 'none' || route.noindex) return [];
  const crumbs = breadcrumbSchema(route.path, route.h1 || route.title);
  const catalog = route._catalog || mergeCatalog(enrichment);
  if (route.schema === 'local') {
    return [crumbs, localBusinessSchema(), organizationSchema(), websiteSchema(), faqSchema(catalog, saleOffers)];
  }
  if (route.schema === 'faq') {
    return [crumbs, itemListSchema(catalog), faqSchema(catalog, saleOffers)];
  }
  if (route.schema === 'product') return [crumbs, productSchema(route, enrichment, reviews, saleOffers)];
  if (route.schema === 'community' || route.path === '/community') return [crumbs];
  if (route.schema === 'near-me') {
    const faq = faqFromItems([
      {
        question: 'Where is an electric scooter showroom near me in Berhampore?',
        answer:
          `Biswajit Power Hub is at Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal ${SHOWROOM_PIN}. Search BISWAJIT POWER HUB on Google Maps or call the showroom.`,
      },
      {
        question: 'Do I need a licence for electric scooters near Berhampore?',
        answer:
          'Customers are responsible for checking the requirements for the exact scooter and meeting all applicable licence, registration, insurance and road-use requirements before riding on public roads. A quoted top speed is not proof of exemption. Ask the showroom for the model documents and confirm with the transport authority if unsure.',
      },
      {
        question: 'Can I test ride today near Chunakhali?',
        answer:
          'Yes — free supervised test rides during showroom hours (open all days 9:00 AM – 8:30 PM). No appointment required.',
      },
    ]);
    return [
      crumbs,
      ...(faq ? [faq] : []),
      webPageAboutDealership({
        name: 'Electric Scooter Near Me in Berhampore',
        url: canonicalFor(route.path),
        description: route.description,
        areaServed: SERVICE_LOCATIONS.map((l) => l.name),
      }),
    ];
  }
  if (route.schema === 'areas') {
    return [
      crumbs,
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Areas served by Biswajit Power Hub in Murshidabad',
        itemListElement: SERVICE_LOCATIONS.map((l, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `Electric scooters for ${l.name}`,
          url: `${BASE}${l.path}`,
        })),
      },
      webPageAboutDealership({
        name: route.h1 || route.title,
        url: canonicalFor(route.path),
        description: route.description,
        areaServed: SERVICE_LOCATIONS.map((l) => l.name),
      }),
    ];
  }
  if (route.schema === 'location') {
    const faq = faqFromItems(route.locationFaqs);
    return [
      crumbs,
      ...(faq ? [faq] : []),
      webPageAboutDealership({
        name: route.h1 || route.title,
        url: canonicalFor(route.path),
        description: route.description,
        areaServed: [route.locationName, 'Murshidabad', 'West Bengal', 'Berhampore'],
      }),
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: `Electric scooter sales for ${route.locationName || 'Murshidabad'}`,
        provider: { '@id': `${BASE}/#dealership` },
        areaServed: {
          '@type': 'City',
          name: route.locationName || 'Murshidabad',
          containedInPlace: { '@type': 'AdministrativeArea', name: 'Murshidabad' },
        },
        serviceType: 'Electric scooter sales, test rides, battery upgrades',
      },
    ];
  }
  if (route.schema === 'contact' || route.path === '/contact' || route.path === '/about') {
    return [crumbs, localBusinessSchema()];
  }
  return [crumbs];
}

const MAPS_URL = 'https://maps.app.goo.gl/2SPHtdi1dhLUHHtb7';

/** Per-route H2 sections for crawlable HTML (Google reads this without JS). */
function pageH2s(catalog = SCOOTERS, offers = []) {
  const fromPrice = catalogFromPrice(catalog, offers);
  const fromBit = fromPrice ? ` from ${fromPrice}` : '';
  const pricesPhrase = priceListPhrase(catalog, offers);
  const publishedCatalog = catalog.some((scooter) => scooter.publishedCatalog === true);
  const modelNames = publishedCatalog
    ? catalog.map((scooter) => scooter.name).join(', ')
    : 'Activa, Zoom, Single Light, and Double Light';
  const entry = catalog.filter((model) => startingPriceOf(model, offers) != null)
    .sort((a, b) => startingPriceOf(a, offers) - startingPriceOf(b, offers))[0];
  const entryLine = entry
    ? `${entry.name}${formatINR(startingPriceOf(entry, offers)) ? ` from ${formatINR(startingPriceOf(entry, offers))}` : ''}`
    : 'our entry model';

  return {
  '/': [
    {
      h2: 'Best Electric Scooters in Berhampore',
      p: `If you are searching for the best electric scooters in Berhampore, Biswajit Power Hub is the local showroom built for Murshidabad families who want clean mobility for everyday trips. Check model documents before riding, and ask the showroom for a written price and battery configuration. From school runs in Berhampore town to weekly markets across Murshidabad, riders choose us for clear pricing, free test rides at Chunakhali Bus Stand, and after-sales support you can walk into. ${pricesPhrase ? `Current starting prices: ${pricesPhrase}.` : 'Ask our team for today’s model and battery-pack prices.'} Typical home charging depends on usage and the local tariff, with servicing and warranty terms confirmed for each model.`,
    },
    {
      h2: publishedCatalog ? 'Current Scooter Models' : 'Popular Models: Activa, Zoom, Single Light & Double Light',
      p: publishedCatalog
        ? `Current models at Biswajit Power Hub: ${modelNames}. Call or WhatsApp to confirm your preferred model is available before coming for a free walk-in test ride in Berhampore. Select a compatible battery to see the current bundle price; if none is available, ask the showroom for a quote.`
        : 'Popular models shown at Biswajit Power Hub include Activa, Zoom, Single Light, and Double Light. Call or WhatsApp to confirm your preferred model is available before coming for a free walk-in test ride in Berhampore. Activa suits riders who need more range for Berhampore–Kandi or Berhampore–Jalangi routes. Zoom feels planted and premium for office commutes across Murshidabad. Double Light balances comfort and price for family errands, while Single Light keeps the cash outlay lowest for first-time EV buyers. Ask about documents for your preferred model, EMI guidance and free test rides.',
    },
    {
      h2: 'Why Choose Biswajit Power Hub?',
      p: 'Why choose Biswajit Power Hub over online-only sellers? Because electric scooters in Berhampore are a showroom decision — battery feel, seat height, and real-world range matter more than a brochure. We explain Central Motor Vehicles rules for low-speed EVs in West Bengal in plain language, help you pick between Standard and Lithium Pro packs where available, and never rush a Murshidabad customer into the wrong model. Customers also trust us for transparent EMI slabs and walk-in servicing.',
    },
    {
      h2: 'Custom Battery Upgrades & Spare Parts',
      p: 'Need more kilometres for Berhampore–Kandi runs? We specialise in custom battery upgrades and stock genuine spare parts — batteries, tyres, body panels, mirrors, and controllers. Many Murshidabad riders upgrade an existing chassis instead of buying brand new when the frame is still strong. Bring your e-scooter to Chunakhali for a fitment quote.',
    },
    {
      h2: 'Visit Our Showroom — Chunakhali Bus Stand, Berhampore',
      p: `Visit our showroom at Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal — ${SHOWROOM_PIN}. Landmark: right at the bus stand, easy to find from anywhere in Murshidabad district. Hours: Open all days 9:00 AM – 8:30 PM. We do not sell online — call, WhatsApp, or get directions and meet us in person for a free test ride.`,
    },
    {
      h2: 'Frequently Asked Questions',
      p: `Common questions cover licence rules for low-speed EVs in West Bengal, showroom prices${fromBit}, range per charge, free test rides in Berhampore, EMI financing, showroom location at Chunakhali, and spare parts plus battery upgrades. Call the showroom for anything not listed here.`,
    },
  ],
  '/best-electric-scooters-berhampore': [
    {
      h2: 'Top Electric Scooters Compared',
      p: `Shoppers searching for the best electric scooters in Berhampore usually want three things: a clear price, confidence in model documentation, and a showroom they can trust in Murshidabad. Biswajit Power Hub specialises in low-speed electric scooters that meet those needs. ${pricesPhrase ? `Current starting prices: ${pricesPhrase}.` : 'Ask our team for current model and battery-pack pricing.'} Check the documents for the exact scooter before riding.`,
    },
    {
      h2: 'Which Model is Best for You?',
      p: `Choosing the best e-scooter in Murshidabad depends on daily kilometres, budget, and who will ride. Longer Berhampore–Kandi or Berhampore–Jalangi routes favour Activa. Premium daily commute feel points to Zoom. Families who want comfort without a high ticket often prefer Double Light. First-time buyers watching every rupee usually land on ${entryLine}. All models are low-speed (≤25 km/h) with EMI options available at the Chunakhali showroom. Still unsure? Sit on each scooter during a free test ride.`,
    },
    {
      h2: 'Why Buy From Biswajit Power Hub?',
      p: 'Unlike online-only sellers, we run a physical showroom at Chunakhali Bus Stand so you can check battery options, ask about battery upgrades, and leave with clear EMI numbers — not pressure selling. Customers across Berhampore and Murshidabad choose us for honest pricing, genuine spares, walk-in servicing, and plain-language explanations of Central Motor Vehicles rules for low-speed EVs. Ready to compare in person? Call the showroom or visit any day, 9 AM to 8:30 PM.',
    },
  ],
  '/low-budget-electric-scooters-berhampore': [
    {
      h2: 'Most Affordable Electric Scooters in Murshidabad',
      p: `Explore the showroom lineup at Biswajit Power Hub, including ${entryLine}. These models suit school drops, market runs, and short Berhampore town trips. Check licence and registration for the exact unit before riding. ${pricesPhrase ? `Current lineup starting prices: ${pricesPhrase}.` : 'Ask our team for current model and battery-pack pricing.'} Visit Chunakhali Bus Stand for warranty and servicing guidance.`,
    },
    {
      h2: 'Save Money With Low Running Costs',
      p: 'Petrol scooters in Murshidabad often cost ₹150–₹300+ per week in fuel for daily city use. Our electric scooters typically run at about ₹0.30–₹0.50 per km with home charging. Example: 30 km/day ≈ ₹270–₹450 per month in electricity versus ₹2,000+ in petrol for many Berhampore riders. Over a year, that savings often covers a large part of your EMI — which is why low budget does not mean low value when you buy electric at Biswajit Power Hub.',
    },
    {
      h2: 'EMI Options Available',
      p: 'Financing is available on all models — ask at the counter for current EMI slabs. Many Berhampore and Murshidabad families choose a low monthly payment while keeping cash free for accessories or a spare charger. Visit Open all days 9 AM–8:30 PM, or call the showroom for today’s stock and EMI options. Free test rides — no appointment needed.',
    },
  ],
  '/no-licence-electric-scooters-west-bengal': [
    {
      h2: 'Do You Need a Licence for Electric Scooters?',
      p: LICENCE_ANSWER_EN,
    },
    {
      h2: 'Check Licence and Registration by Model',
      p: 'Ask the Biswajit Power Hub team to confirm the requirements for the exact model you are considering. Check the live catalogue for current models and battery options.',
    },
  ],
  '/battery-upgrade-berhampore': [
    {
      h2: "Increase Your Scooter's Range",
      p: "Increase your scooter's range with a custom battery upgrade at Biswajit Power Hub in Berhampore. Many Murshidabad riders love their low-speed e-scooter but wish one charge covered Berhampore–Kandi or longer market days. A higher ampere-hour (AH) pack — or stepping up to Lithium Pro on eligible models — stretches kilometres between plugs. Range depends on model and pack — check live inventory or ask at the showroom. WhatsApp the showroom with your scooter make and current AH for a quick estimate.",
    },
    {
      h2: 'Battery Upgrade Process',
      p: 'Bring your e-scooter to Biswajit Power Hub near Chunakhali Bus Stand, Berhampore. We inspect the controller, connectors, and chassis, recommend a compatible pack, share clear pricing, and schedule fitment — usually the same visit when parts are in stock. Hours: Open all days 9:00 AM – 8:30 PM. If your scooter is ageing overall, compare Activa and Zoom Lithium Pro options, then decide with our team. Pair upgrades with a free test ride or browse spare parts and accessories at Chunakhali across Murshidabad.',
    },
  ],
  '/test-ride-berhampore': [
    {
      h2: 'How to Book a Free Test Ride',
      p: `How to book a free test ride in Berhampore: walk into Biswajit Power Hub at Chunakhali Bus Stand any day between 9:00 AM and 8:30 PM. No appointment is required for our low-speed models. To try ${modelNames}, call or WhatsApp the showroom to confirm your preferred model is available before coming. Check the exact model’s applicable requirements before riding and follow showroom staff instructions. Ask about genuine spare parts and battery upgrades after the ride.`,
    },
    {
      h2: 'What to Expect at Our Showroom',
      p: `Expect a friendly walkthrough of no-licence rules in West Bengal, side-by-side comparison of Activa, Zoom, Single Light, and Double Light, and a supervised ride on safe nearby roads around Chunakhali when weather and traffic allow. Address: Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal ${SHOWROOM_PIN}. After the ride we can discuss EMI, battery upgrades, and today’s on-road price for riders across Murshidabad.`,
    },
  ],
  '/community': [
    {
      h2: 'What Our Community Says',
      p: 'Real stories from riders across Berhampore and Murshidabad who chose Activa, Zoom, Single Light, or Double Light at our Chunakhali showroom — low-speed options, honest pricing, and walk-in support. Customers praise free test rides, clear EMI guidance, battery upgrade options, and the convenience of a showroom right at Chunakhali Bus Stand. Visit Open all days 9 AM–8:30 PM or call the showroom to experience the same service that earned these testimonials across Murshidabad.',
    },
    {
      h2: 'Join Our Community',
      p: 'Bought from our Chunakhali showroom? Your Google review helps other Berhampore and Murshidabad riders find Biswajit Power Hub. Search Biswajit Power Hub Berhampore on Google and leave a review after your visit, or share your story with Our Community on this page. We appreciate honest feedback about models, EMI, and after-sales support.',
    },
  ],
  [FINANCE_TERMS_PATH]: FINANCE_TERMS_SECTIONS.map(({ en: [h2, p] }) => ({ h2, p })),
  [EV_MISSION_PATH]: [...evMissionCopy('en').facts, [evMissionCopy('en').planTitle, evMissionCopy('en').comparison]].map(([h2, p]) => ({ h2, p })),
  [EXCHANGE_PATH]: [...exchangeCopy('en').steps, [exchangeCopy('en').value, exchangeCopy('en').valueBody], [exchangeCopy('en').electric, exchangeCopy('en').electricBody], ...exchangeCopy('en').faqs].map(([h2, p]) => ({ h2, p })),
  '/wholesale': [
    {
      h2: 'Electric scooters, batteries and spare parts',
      p: 'Contact Biswajit Power Hub in Berhampore for wholesale prices, availability and order details. Share the product category, approximate quantity, relevant scooter model and your town or district.',
    },
  ],
  '/about': [
    {
      h2: 'Our Story',
      p: 'Established November 2025. GSTIN: 19AKFPH1283D1ZE. Our story begins in Berhampore, Murshidabad — where rising petrol costs and complicated paperwork kept everyday families from switching to electric. Biswajit Power Hub opened at Chunakhali Bus Stand to make clean, low-cost mobility practical: low-speed electric scooters for everyday riding. From day one we focused on showroom honesty — sit on the scooter, take a free test ride, and leave with clear EMI numbers.',
    },
    {
      h2: 'Why We Started Biswajit Power Hub',
      p: 'Murshidabad deserved a trusted electric scooter dealer who explains West Bengal no-licence rules in plain language and stands behind every sale. We built a showroom culture around everyday affordability, low running cost with home charging, and after-sales support you can actually visit at Chunakhali Bus Stand, Berhampore.',
    },
  ],
  '/contact': [
    {
      h2: 'Visit Our Showroom in Berhampore',
      p: `Find Biswajit Power Hub at Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal — ${SHOWROOM_PIN}. Landmark: Near Chunakhali Bus Stand. We do not sell online — visit for free test rides, EMI guidance, and battery upgrades. Get directions on Google Maps or call before you arrive.`,
    },
    {
      h2: 'Contact Information',
      p: 'Call or WhatsApp the showroom · Hours Open all days 9:00 AM – 8:30 PM. Reach us from anywhere in Murshidabad district — we are right at the bus stand.',
    },
  ],
  '/scooters': [
    {
      h2: 'Low-Speed Electric Scooters',
      p: 'Browse Activa, Zoom, Single Light, and Double Light at Biswajit Power Hub in Berhampore. Ask about model documents, home charging, EMI options and free test rides at Chunakhali Bus Stand, Murshidabad.',
    },
    {
      h2: `Compare Prices${fromPrice ? ` Starting ${fromPrice}` : ''}`,
      p: `${pricesPhrase ? `Current model prices: ${pricesPhrase}.` : 'Ask our team for current model and battery-pack pricing.'} Visit our showroom Open all days 9 AM–8:30 PM or call the showroom for today’s stock and colours across Murshidabad.`,
    },
  ],
  };
}

const MODEL_H2S = [
  {
    h2: 'See this model at the showroom',
    p: 'Visit Biswajit Power Hub at Chunakhali Bus Stand in Berhampore for a test ride. Ask the showroom to confirm current stock, colours, and model specifications.',
  },
  {
    h2: 'Battery options and pricing',
    p: 'Ask the showroom which battery packs are available for this model. The on-road price and EMI depend on your selected pack and applicable finance terms.',
  },
];

function sectionsHtml(route) {
  if (route.path === PRICE_COMPARISON.path) {
    const guide = PRICE_COMPARISON;
    const cards = PRICE_EXAMPLES.map((entry, index) => {
      const gap = index > 0 && priceGap(entry) > 0
        ? `<p>${escapeHtml(formatINR(priceGap(entry)))} above the Single Light price shown</p>`
        : '';
      return `<li style="padding-top:0.75rem"><h3>${escapeHtml(entry.name)}</h3>
        <p><strong>${escapeHtml(formatINR(entry.price))}</strong> · ${escapeHtml(entry.battery)}</p>
        ${gap}<p>${escapeHtml(entry.basis)}</p>
        <p><a href="${escapeHtml(entry.source)}">${escapeHtml(entry.sourceLabel)}</a></p>
        </li>`;
    }).join('');
    return `<section><h2>Three published prices, side by side</h2>
      <p>Prices checked <time datetime="${guide.dateISO}">${escapeHtml(guide.dateLabel)}</time>.</p>
      <p>${escapeHtml(guide.note)}</p><ul>${cards}</ul></section>
      <section><h2>Before you compare two quotes</h2>
      <ul>${PRICE_CHECKLIST.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section>`;
  }
  const location = SERVICE_LOCATIONS.find(({ path }) => path === route.path);
  if (location) {
    return `<section><h2>Visit from ${escapeHtml(location.name)}</h2>
      <p>${escapeHtml(location.intro)}</p><p>${escapeHtml(location.localNote)}</p>
      <p>Our only showroom is at Chunakhali Bus Stand, Nimtala, Berhampore ${SHOWROOM_PIN}.
      <a href="${escapeHtml(showroomDirectionsFrom(location.name))}">Get directions from ${escapeHtml(location.name)}</a>.
      Call before travelling to confirm stock and test-ride availability.</p></section>`;
  }
  const catalog = route._catalog || SCOOTERS;
  let sections = pageH2s(catalog, route._offers || [])[route.path];
  if (!sections && route.path?.startsWith('/scooters/') && route.schema === 'product') {
    sections = MODEL_H2S.map((s) => ({
      h2: s.h2.replace('this model', route.productName || 'this scooter'),
      p: s.p,
    }));
    const model = catalog.find(({ id }) => route.path === `/scooters/${id}`);
    const quotes = model ? availableQuotes(model, route._offers) : [];
    if (stockOf(model) === 'out_of_stock') {
      sections[0].p = 'This model is marked out of stock. Contact the showroom about restocking or available alternatives.';
      sections[1].p = 'A current purchase price is not displayed for this unavailable model.';
    } else if (quotes.length) {
      sections[1].p = quotes.map(({ name, price }) => `${name || 'Configured scooter'}: ${formatINR(price)}`).join(' · ')
        + '. Confirm pack availability and the final written quote before visiting.';
    }
  }
  if (!sections) {
    sections = [
      {
        h2: 'Biswajit Power Hub — Berhampore & Murshidabad',
        p:
          route.crawlText ||
          'Visit Biswajit Power Hub at Chunakhali Bus Stand, Berhampore, Murshidabad for low-speed electric scooters, EMI, battery upgrades, and free test rides. Call the showroom. Open all days 9 AM–8:30 PM.',
      },
      {
        h2: 'Visit Our Showroom',
        p: `Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal ${SHOWROOM_PIN}. Get directions on Google Maps or WhatsApp us before you arrive.`,
      },
    ];
  }
  return sections
    .map(
      (s) =>
        `<section style="margin-top:2rem;padding-top:1rem;border-top:1px solid #e5e5e5;"><h2 style="font-size:1.35rem;margin:0 0 0.75rem;color:#1a1a1a;">${escapeHtml(s.h2)}</h2><p style="margin:0;line-height:1.7;">${escapeHtml(s.p)}</p></section>`,
    )
    .join('\n');
}

function modelCardsHtml(catalog = SCOOTERS, offers = []) {
  const models = catalog.map((s) => ({
    id: s.id,
    name: s.name,
    price: formatINR(startingPriceOf(s, offers)),
    soldOut: stockOf(s) === 'out_of_stock',
  }));
  return `<div style="display:grid;gap:1rem;margin:1.5rem 0;">${models
    .map(
      (m) => `<article style="border:1px solid #e5e5e5;border-radius:12px;padding:1rem;background:#fff;">
      <p style="margin:0.75rem 0 0;font-weight:700;">${escapeHtml(m.name)}</p>
      <p style="margin:0.35rem 0;">${m.soldOut ? 'Out of stock' : m.price ? `From ${escapeHtml(m.price)}` : 'Ask the showroom for a price'}</p>
      <p style="margin:0;"><a href="${BASE}/scooters/${m.id}">View Details</a></p>
    </article>`,
    )
    .join('')}</div>`;
}

const FALLBACK_LINK_GROUPS = {
  '/': {
    title: 'Explore the showroom',
    links: [
      { path: '/guides', label: 'Electric scooter guides' },
      { path: '/areas-we-serve', label: 'Areas we serve' },
      { path: '/warranty-service-help', label: 'Warranty and service help' },
      { path: '/battery-scooty-berhampore', label: 'Battery scooty in Berhampore' },
      { path: '/electric-scooter-near-me-berhampore', label: 'Find a showroom near Berhampore' },
    ],
  },
  '/guides': {
    title: 'Read our guides',
    links: BLOG_POSTS.map(({ path, title }) => ({ path, label: title })),
  },
  '/areas-we-serve': {
    title: 'Explore areas we serve',
    links: SERVICE_LOCATIONS.map(({ path, name }) => ({ path, label: name })),
  },
  '/service': {
    title: 'After-sales support',
    links: [{ path: '/warranty-service-help', label: 'Warranty and service help' }],
  },
};

function fallbackLinkGroup(route) {
  const group = route.path === '/accessories'
    ? { title: 'Browse parts and accessories', links: route._accessoryLinks || [] }
    : (Object.hasOwn(FALLBACK_LINK_GROUPS, route.path) ? FALLBACK_LINK_GROUPS[route.path] : null);
  if (!group?.links.length) return '';
  const links = group.links.map(({ path, label }) =>
    `<li><a href="${escapeHtml(path)}">${escapeHtml(label)}</a></li>`,
  ).join('');
  return `<nav aria-labelledby="seo-related-pages" style="margin-top:2rem;"><h2 id="seo-related-pages">${escapeHtml(group.title)}</h2><ul>${links}</ul></nav>`;
}

function crawlableBody(route, heroUrl = null) {
  const h1 = escapeHtml(route.h1 || route.title);
  const desc = escapeHtml(route.description);
  const showCards = route.path === '/' || route.path === '/scooters';
  const catalog = route._catalog || SCOOTERS;
  const homeLcp = route.path === '/' ? heroLcpImg(heroUrl) : '';
  // Public, human-readable fallback. React replaces this subtree when it mounts.
  return `
<div id="seo-static">
${homeLcp}
<nav aria-label="Showroom CTAs" style="display:flex;flex-wrap:wrap;gap:0.5rem;padding:0.75rem 1rem;background:#fff;border-bottom:1px solid #E5E7EE;">
  <a href="/api/showroom-contact" style="display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0.75rem 1.25rem;background:#DE0039;color:#fff;font-weight:700;text-decoration:none;border-radius:8px;">Call or WhatsApp the showroom</a>
  <a href="${MAPS_URL}" style="display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0.75rem 1rem;color:#00368F;font-weight:700;text-decoration:none;">Get Directions</a>
</nav>
<main data-seo-prerender="true" style="font-family:Inter,Montserrat,system-ui,sans-serif;max-width:800px;min-height:100vh;box-sizing:border-box;margin:0 auto;padding:20px 16px 48px;line-height:1.6;color:#212121;">
  <h1 style="color:#212121;font-size:2rem;font-weight:400;line-height:1.1;letter-spacing:-0.03em;">${h1}</h1>
  <p>${desc}</p>
  ${['/contact', '/test-ride-berhampore'].includes(route.path) ? `<section id="how-to-find-us" style="scroll-margin-top:4.5rem;"><h2>How to find us</h2><p>Chunakhali Bus Stand, Nimtala, Berhampore, Murshidabad, West Bengal ${SHOWROOM_PIN}. <a href="${MAPS_URL}">Get directions on Google Maps</a>.</p></section>` : ''}
  ${['/', '/scooters', '/contact', '/finance', '/offers'].includes(route.path) ? `<p><a href="${EXCHANGE_PATH}">Bring your old ride. Go electric. Explore petrol bike and scooty exchange.</a></p>` : ''}
  ${['/', EXCHANGE_PATH].includes(route.path) ? `<p><a href="${EV_MISSION_PATH}">Join the Save the Environment Mission: Switch to EV</a></p>` : ''}
  ${route.path === EV_MISSION_PATH ? `<img src="${EV_MISSION_ART}" alt="" width="720" height="450" style="max-width:100%;height:auto"><p><a href="/scooters">Explore scooters</a> · <a href="/test-ride-berhampore">Book a free test ride</a> · <a href="${EXCHANGE_PATH}">Petrol exchange</a> · <a href="/service/battery">Battery service</a></p><h2>Research and sources</h2><ul>${EV_MISSION_SOURCES.map(({ title, href }) => `<li><a href="${escapeHtml(href)}">${escapeHtml(title)}</a></li>`).join('')}</ul>` : ''}
  ${route.path === EXCHANGE_PATH ? `<img src="/exchange-petrol-to-electric.svg" alt="" width="720" height="388" style="display:block;width:100%;height:auto;border-radius:1.25rem;" decoding="async">` : ''}
  ${['/terms', '/sales-terms', '/test-ride-berhampore', '/ad-landing'].includes(route.path) ? `<p>${escapeHtml(LICENCE_ANSWER_EN)}</p>` : ''}
  ${route.path === '/service/battery' ? '<p>Follow your battery and charger manuals. If a battery is damaged, wet, swollen or unusually hot, do not use or charge it. Call the showroom for advice before transporting it.</p>' : ''}
  ${route.path === '/finance' ? '<section id="emi-calculator"><h2>EMI calculator</h2><p>Enable JavaScript to use the interactive calculator. Estimates are not loan offers. The lender decides approval and terms.</p><a href="/finance-terms">Finance &amp; EMI terms</a></section>' : ''}
  ${sectionsHtml(route)}
  ${fallbackLinkGroup(route)}
  ${showCards ? `<h2 style="font-size:1.35rem;color:#1a1a1a;margin-top:2rem;">Popular Models: Activa, Zoom, Single Light &amp; Double Light</h2>${modelCardsHtml(catalog, route._offers || [])}` : ''}
  <p style="margin-top:2rem;"><a href="${BASE}/scooters">Electric scooters in Berhampore</a> · <a href="${BASE}/best-electric-scooters-berhampore">Best electric scooters Berhampore</a> · <a href="${BASE}/contact">Visit showroom</a> · <a href="${BASE}/test-ride-berhampore">Free test ride</a></p>
</main>
<footer style="background:#212121;color:#fff;padding:2rem 1rem;">
  <div style="max-width:960px;margin:0 auto;display:grid;gap:1.5rem;">
    <div>
      <img src="${BASE}/logo.png" alt="Biswajit Power Hub logo" width="40" height="40" style="height:40px;width:40px;border-radius:10px;object-fit:cover;" />
      <p style="font-weight:700;margin:0.75rem 0 0.25rem;">Biswajit Power Hub</p>
      <p style="margin:0;color:rgba(255,255,255,0.65);">Premium Electric Scooters in Berhampore, Murshidabad</p>
    </div>
    <div>
      <p style="font-weight:700;font-size:0.875rem;color:#81C032;">Quick Links</p>
      <p style="margin:0.5rem 0;"><a href="${BASE}/" style="color:#fff;">Home</a> · <a href="${BASE}/scooters" style="color:#fff;">Scooters</a> · <a href="${BASE}/best-electric-scooters-berhampore" style="color:#fff;">Best in Berhampore</a> · <a href="${BASE}/low-budget-electric-scooters-berhampore" style="color:#fff;">Low Budget</a> · <a href="${BASE}/no-licence-electric-scooters-west-bengal" style="color:#fff;">Riding rules</a> · <a href="${BASE}/battery-upgrade-berhampore" style="color:#fff;">Battery Upgrade</a> · <a href="${BASE}/test-ride-berhampore" style="color:#fff;">Test Ride</a> · <a href="${BASE}/accessories" style="color:#fff;">Accessories</a> · <a href="${BASE}/compare" style="color:#fff;">Compare</a> · <a href="${BASE}/community" style="color:#fff;">Our Community</a> · <a href="${BASE}/offers" style="color:#fff;">Offers</a> · <a href="${BASE}${PRICE_COMPARISON.path}" style="color:#fff;">${PRICE_COMPARISON.linkLabel}</a> · <a href="${BASE}${CUSTOMER_HANDOVER_PAGE.path}" style="color:#fff;">Customer Handovers</a> · <a href="${BASE}${EXCHANGE_PATH}" style="color:#fff;">Petrol bike &amp; scooty exchange</a> · <a href="${BASE}${EV_MISSION_PATH}" style="color:#fff;">Switch to EV mission</a> · <a href="${BASE}/wholesale" style="color:#fff;">Wholesale</a> · <a href="${BASE}/finance" style="color:#fff;">Finance</a> · <a href="${BASE}${FINANCE_TERMS_PATH}" style="color:#fff;">Finance &amp; EMI terms</a> · <a href="${BASE}/service" style="color:#fff;">Service</a> · <a href="${BASE}/service/battery" style="color:#fff;">Battery warranty check</a> · <a href="${BASE}/about" style="color:#fff;">About</a> · <a href="${BASE}/contact" style="color:#fff;">Contact</a> · <a href="${BASE}/contact#how-to-find-us" style="color:#fff;">How to find us</a></p>
    </div>
    <div>
      <p style="font-weight:700;font-size:0.875rem;color:#81C032;">Contact</p>
      <address style="font-style:normal;margin:0.5rem 0;color:rgba(255,255,255,0.8);line-height:1.6;">
        Chunakhali Bus Stand, Nimtala<br />
        Berhampore, Murshidabad<br />
        West Bengal — ${SHOWROOM_PIN}
      </address>
      <p style="margin:0.5rem 0;"><a href="/api/showroom-contact" style="color:#fff;">Current call and WhatsApp options</a></p>
      <p style="margin:0.5rem 0;color:rgba(255,255,255,0.65);">Hours: Open all days 9:00 AM – 8:30 PM</p>
      <p style="margin:0.75rem 0;"><a href="${MAPS_URL}" style="display:inline-flex;min-height:48px;align-items:center;padding:0.75rem 1.25rem;background:#81C032;color:#142006;font-weight:700;text-decoration:none;border-radius:999px;">Get Directions</a></p>
    </div>
  </div>
  <p style="text-align:center;margin:2rem 0 0;color:rgba(255,255,255,0.55);font-size:0.875rem;">© 2026 Biswajit Power Hub. Electric Scooter Dealer in Berhampore, Murshidabad.</p>
  <p style="text-align:center;margin:0.5rem 0 0;color:rgba(255,255,255,0.55);font-size:0.875rem;">Best Electric Scooters in Berhampore | Low Running Cost</p>
  <p style="text-align:center;margin:0.75rem 0 0;font-size:0.875rem;"><a href="${BASE}/terms" style="color:#fff;">Terms of Service</a> · <a href="${BASE}/sales-terms" style="color:#fff;">Sales Terms &amp; Warranty</a> · <a href="${BASE}/gallery" style="color:#fff;">Showroom Gallery</a> · <a href="${BASE}/privacy" style="color:#fff;">Privacy Policy</a> · <a href="${BASE}/about" style="color:#fff;">About</a> · <a href="${BASE}/social" style="color:#fff;">Social</a></p>
</footer>
</div>`;
}

function injectMeta(html, route, { heroUrl } = {}) {
  const url = canonicalFor(route.path);
  const title = escapeHtml(route.title);
  const desc = escapeHtml(route.description);
  const og = `${BASE}/og-image.png`;

  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${title}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${desc}" />`,
  );
  if (/rel="canonical"/i.test(out)) {
    out = out.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${url}" />`);
  } else {
    out = out.replace('</head>', `    <link rel="canonical" href="${url}" />\n  </head>`);
  }
  out = out.replace(/property="og:title"\s+content="[^"]*"/i, `property="og:title" content="${title}"`);
  out = out.replace(/property="og:description"\s+content="[^"]*"/i, `property="og:description" content="${desc}"`);
  out = out.replace(/property="og:url"\s+content="[^"]*"/i, `property="og:url" content="${url}"`);
  out = out.replace(/property="og:image"\s+content="[^"]*"/i, `property="og:image" content="${og}"`);
  out = out.replace(/name="twitter:title"\s+content="[^"]*"/i, `name="twitter:title" content="${title}"`);
  out = out.replace(/name="twitter:description"\s+content="[^"]*"/i, `name="twitter:description" content="${desc}"`);
  out = out.replace(/name="twitter:image"\s+content="[^"]*"/i, `name="twitter:image" content="${og}"`);

  // Local geo meta (reinforces Murshidabad targeting for crawlers reading static HTML)
  out = out.replace(/<meta\s+name="geo\.(region|placename|position)"\s+content="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace(/<meta\s+name="ICBM"\s+content="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace(
    '</head>',
    `    <meta name="geo.region" content="IN-WB" />
    <meta name="geo.placename" content="Berhampore, Murshidabad" />
    <meta name="geo.position" content="24.116865;88.2914134" />
    <meta name="ICBM" content="24.116865, 88.2914134" />
  </head>`,
  );

  // Robots: replace existing or inject
  out = out.replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>\s*/gi, '');
  const robots = route.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large';
  out = out.replace('</head>', `    <meta name="robots" content="${robots}" />\n  </head>`);

  // hreflang
  out = out.replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace(
    '</head>',
    `    <link rel="alternate" hreflang="en-IN" href="${url}" />\n    <link rel="alternate" hreflang="x-default" href="${url}" />\n  </head>`,
  );

  // Optional GSC verification (set VITE_GOOGLE_SITE_VERIFICATION in Vercel)
  out = out.replace(/<meta\s+name="google-site-verification"\s+content="[^"]*"\s*\/?>\s*/gi, '');
  if (GSC_VERIFICATION) {
    out = out.replace(
      '</head>',
      `    <meta name="google-site-verification" content="${escapeHtml(GSC_VERIFICATION)}" />\n  </head>`,
    );
  }

  // Homepage LCP: strip any prior hero preload, then inject early-discoverable tags
  out = out.replace(
    /<link\s+rel="preload"\s+as="image"[^>]*>\s*/gi,
    '',
  );
  if (route.path === '/' && heroUrl) {
    out = out.replace('</head>', `${heroPreloadTags(heroUrl)}  </head>`);
  }

  // Strip previous injected ld+json from fallback runs; keep GA scripts
  out = out.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '');

  const scripts = schemasFor(route, route._enrichment || {}, route._reviews || [], route._offers || [])
    .map((s) => `    <script type="application/ld+json" data-prerender-jsonld="true">${JSON.stringify(s)}</script>`)
    .join('\n');
  if (scripts) out = out.replace('</head>', `${scripts}\n  </head>`);

  const ns = crawlableBody(route, heroUrl);
  if (/<div id="root">[\s\S]*?<\/div>/i.test(out)) {
    out = out.replace(/<div id="root">[\s\S]*?<\/div>/i, `<div id="root">\n      ${ns}\n    </div>`);
  } else {
    out = out.replace('<div id="root"></div>', `<div id="root">\n      ${ns}\n    </div>`);
  }

  return out;
}

function outPathFor(path) {
  if (path === '/') return join(DIST, 'index.html');
  return join(DIST, path.replace(/^\//, ''), 'index.html');
}

const shellPath = join(DIST, 'index.html');
if (!existsSync(shellPath)) {
  console.error('[fallback-prerender] dist/index.html missing');
  process.exit(1);
}

const shell = stripPublicRoutePreloads(readFileSync(shellPath, 'utf8'));
const manifestPath = join(DIST, '.vite', 'manifest.json');
const routeManifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
const appShell = shell
  .replace(/<div id="root">[\s\S]*?(?=<\/body>)/i, `<div id="root"></div>
    <noscript><p>JavaScript is required for this page. <a href="/">Visit the public website</a>.</p></noscript>
  `)
  .replace(/<title>[^<]*<\/title>/i, '<title>Biswajit Power Hub</title>')
  .replace(/<meta\s+name="robots"[^>]*>\s*/gi, '')
  .replace('</head>', '    <meta name="robots" content="noindex,nofollow" />\n  </head>');
writeFileSync(join(DIST, 'app-shell.html'), appShell, 'utf8');
const [enrichment, publicPriceSettings, activeSales, liveReviews, heroUrl] = await Promise.all([
  fetchScooterEnrichment(),
  fetchPublicPriceSettings(),
  fetchCurrentSales(),
  fetchApprovedReviewsForBuild(),
  fetchHeroImageUrlForBuild(),
]);
setUniversalBatteryState(publicPriceSettings);
const liveCatalog = mergeCatalog(enrichment, publicPriceSettings);
const publicEnrichment = Object.fromEntries(liveCatalog.map((scooter) => [scooter.id, scooter]));
console.log(`[fallback-prerender] ${liveReviews.length} approved review(s) available; no business review rating schema`);
console.log(
  `[fallback-prerender] catalog from-price ${catalogFromPrice(liveCatalog, activeSales) || 'n/a'} (${liveCatalog.length} models)`,
);
console.log(`[fallback-prerender] homepage hero preload ${heroUrl ? 'yes' : 'no'}`);
const catalogNoindex = await buildNoindexCatalogRoutes(liveCatalog);
const allRoutes = [
  ...buildRoutes(liveCatalog, activeSales).map((r) => ({
    ...r,
    _catalog: liveCatalog,
    ...(r.path === '/accessories' ? {
      _accessoryLinks: catalogNoindex.filter((entry) => entry.path.startsWith('/accessories/'))
        .map(({ path, h1 }) => ({ path, label: h1 })),
    } : {}),
    ...(r.schema === 'product' ? { _enrichment: publicEnrichment } : {}),
    _offers: activeSales,
    _reviews: liveReviews,
  })),
  ...catalogNoindex,
];

let count = 0;
let noindexCount = 0;
for (const route of allRoutes) {
  const html = addPublicRoutePreload(injectMeta(shell, route, { heroUrl }), route.path, routeManifest);
  const out = outPathFor(route.path);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, 'utf8');
  count += 1;
  if (route.noindex) noindexCount += 1;
  console.log(`[fallback-prerender] ${route.path}${route.noindex ? ' (noindex)' : ''}`);
}

// Vite copies public/404.html as a standalone, no-JavaScript error document.
console.log('[fallback-prerender] kept standalone /404.html');

console.log(
  `[fallback-prerender] wrote ${count} routes for ${BASE} (${noindexCount} noindex stubs)`,
);
