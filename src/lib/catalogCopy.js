/** Live catalog copy — prices/ranges from inventory, not hardcoded marketing tables. */

import { formatINR } from './utils.js';
import { quoteScooterPrice, quoteStartingPrice } from './salePrice.js';
import { getVerifiedStartingPrice } from './verifiedPricing.js';
import { bestBundleEstimate, formatPackEstimate, lowestAvailableBundle, selectableBundlePacks } from './bundlePresentation.js';

/** Editorial “best for” lines — not inventory fields. */
export const BEST_FOR_BY_ID = {
  activa: 'Longer Murshidabad trips',
  zoom: 'Premium daily commute',
  'double-light': 'Family errands',
  'single-light': 'Lowest budget',
};

const FALLBACK_ORDER = ['activa', 'zoom', 'double-light', 'single-light'];

function startingQuote(scooter, offers) {
  return lowestAvailableBundle(scooter, (price) => quoteScooterPrice(price, scooter.id, offers, scooter))?.priced
    || { sale: 0, list: 0, percent: 0, onSale: false };
}

export function catalogMinPrice(scooters = [], offers) {
  const prices = (scooters || [])
    .map((s) => startingQuote(s, offers).sale)
    .filter((p) => Number.isFinite(p) && p > 0);
  if (!prices.length) return null;
  return Math.min(...prices);
}

export function formatCatalogFromPrice(scooters = [], offers) {
  const min = catalogMinPrice(scooters, offers);
  return min != null ? formatINR(min) : null;
}

/** Sale rows must only advertise prices backed by a verified inventory source. */
export function buildVerifiedOfferRows(scooters = [], offers) {
  return (scooters || [])
    .map((scooter) => ({ scooter, quote: startingQuote(scooter, offers) }))
    .filter((row) => row.quote.onSale);
}

/**
 * Comparison rows for SEO / marketing tables from live scooters.
 * Sorted by starting price ascending.
 */
export function buildComparisonRows(scooters = [], offers) {
  const list = [...(scooters || [])];
  list.sort((a, b) => {
    const pa = getVerifiedStartingPrice(a) != null ? quoteStartingPrice(a, offers).sale : Number.POSITIVE_INFINITY;
    const pb = getVerifiedStartingPrice(b) != null ? quoteStartingPrice(b, offers).sale : Number.POSITIVE_INFINITY;
    if (pa !== pb) return pa - pb;
    const ia = FALLBACK_ORDER.indexOf(a.id);
    const ib = FALLBACK_ORDER.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return list.map((s) => {
    const quote = startingQuote(s, offers);
    const verified = quote.sale > 0;
    return {
      id: s.id,
      slug: s.id,
      model: s.name,
      price: verified ? formatINR(quote.sale) : null,
      priceValue: verified ? quote.sale : null,
      listPrice: verified && quote.onSale ? formatINR(quote.list) : '',
      onSale: verified && quote.onSale,
      salePercent: verified && quote.onSale ? quote.percent : 0,
      range: rangeCopy(s) || '—',
      topSpeed: s.topSpeed != null ? `${s.topSpeed} km/h` : '—',
      bestFor: BEST_FOR_BY_ID[s.id] || s.tagline || 'Daily rides',
      noLicence: !!s.noLicence,
    };
  });
}

/** Soft price FAQ answer from live catalog. */
export function buildPriceFaqAnswer(scooters = [], offers) {
  const rows = buildComparisonRows(scooters || [], offers).filter((row) => row.priceValue != null);
  if (!rows.length) {
    return 'At Biswajit Power Hub, electric scooter prices depend on model and battery pack. Ask for today’s starting price and EMI at our Berhampore showroom.';
  }
  const from = formatINR(Math.min(...rows.map((row) => row.priceValue)));
  const parts = rows.map((r) => `${r.model} from ${r.price}`).join(', ');
  return `At Biswajit Power Hub, electric scooters start from ${from}. Current starting prices: ${parts}. EMI options are available — confirm today’s offer at the showroom.`;
}

function rangeCopy(scooter) {
  const best = bestBundleEstimate(scooter);
  return best ? `${formatPackEstimate(best, 'en')} with ${best.name}` : null;
}

export function buildSiteFaqs(baseFaqs = [], scooters = [], offers) {
  return (baseFaqs || []).map((faq) => {
    if (/price of electric scooters/i.test(faq.question || '')) {
      return { ...faq, answer: buildPriceFaqAnswer(scooters, offers) };
    }
    if (/range per full charge/i.test(faq.question || '')) {
      const ranges = (scooters || [])
        .map((s) => rangeCopy(s))
        .filter(Boolean);
      if (!ranges.length) return { ...faq, answer: 'Estimated range varies by model, battery pack and riding conditions. Ask the showroom for the current estimate for your chosen setup.' };
      return {
        ...faq,
        answer: `Range depends on model, battery pack and riding conditions. Our available packs have estimates such as ${ranges.join('; ')}. Custom battery upgrades are also available at our Berhampore showroom for extra range.`,
      };
    }
    return faq;
  });
}

/** PDP / meta description with live starting price. */
export function buildModelSeo(scooter, baseMeta = {}, offers) {
  if (!scooter) return baseMeta;
  const quote = startingQuote(scooter, offers);
  const verified = quote.sale > 0;
  const price = verified ? formatINR(quote.sale) : '';
  const saleNote = verified && quote.onSale ? ` (was ${formatINR(quote.list)})` : '';
  const range = rangeCopy(scooter);
  const packs = selectableBundlePacks(scooter);
  const packNote = packs.length > 1 ? ' Battery pack options available.' : '';
  return {
    title:
      baseMeta.title ||
      `${scooter.name} Electric Scooter Berhampore — Price & Test Ride`,
    description: `Buy ${scooter.name} at Biswajit Power Hub, Chunakhali, Berhampore.${scooter.noLicence ? ' No licence required.' : ''}${verified ? ` From ${price}${saleNote}.` : ' Ask us for the current model and battery-pack price.'}${range ? ` Best estimated range: ${range}, per charge.` : ''}${packNote} Book test ride. Call 096355 05436.`,
    h1:
      baseMeta.h1 ||
      `${scooter.name} Electric Scooter in Berhampore — Price, Features & Test Ride`,
  };
}
