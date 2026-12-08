import { getScooterVariants } from './scooterVariants.js';
import { getVerifiedStartingPrice, hasVerifiedPackPrices } from './verifiedPricing.js';
import { knownDetailText, positiveDetailNumber } from './modelDetailFacts.js';

const RANGE_NOTE = /(^|\.)\s*Estimated range: ([1-9]\d{0,2})[–-]([1-9]\d{0,2}) km per charge\.$/;

export function selectableBundlePacks(scooter) {
  if (!scooter || scooter.stock === 'out_of_stock') return [];
  return getScooterVariants(scooter).filter((pack) => pack.stockStatus !== 'out_of_stock' && pack.stock !== 'out_of_stock');
}

/** Read only the exact committed range sentence; a mismatch must not overwrite the known minimum. */
export function packEstimatedRange(pack) {
  const min = positiveDetailNumber(pack?.range);
  if (min == null) return null;
  const note = knownDetailText(pack?.batteryWarranty)?.match(RANGE_NOTE);
  const upper = note && Number(note[2]) === min && Number(note[3]) >= min ? Number(note[3]) : min;
  return { min, max: upper };
}

export function packWarrantyText(value) {
  return knownDetailText(knownDetailText(value)?.replace(RANGE_NOTE, '$1'));
}

export function formatPackEstimate(estimate, locale) {
  if (!estimate) return null;
  const bn = locale === 'bn';
  const number = new Intl.NumberFormat(bn ? 'bn-IN' : 'en-IN', { maximumFractionDigits: 2 });
  const low = number.format(estimate.min);
  const high = number.format(estimate.max);
  return `${estimate.min === estimate.max ? high : `${low}–${high}`} ${bn ? 'কিমি' : 'km'}`;
}

/** Never choose a missing range, hidden pack, anonymous pack or out-of-stock model. */
export function bestBundleEstimate(scooter) {
  return selectableBundlePacks(scooter).reduce((best, pack) => {
    const name = knownDetailText(pack.name);
    const range = packEstimatedRange(pack);
    if (!name || !range) return best;
    if (!best || range.max > best.max || (range.max === best.max && range.min > best.min)) {
      return { ...range, name, id: pack.id };
    }
    return best;
  }, null);
}

/** Display the cheapest purchasable quote, not a base price or an unavailable pack. */
export function lowestAvailableBundle(scooter, quote) {
  if (!scooter || scooter.stock === 'out_of_stock') return null;
  const allPacks = getScooterVariants(scooter);
  if (!allPacks.length) {
    const starting = getVerifiedStartingPrice(scooter);
    if (starting == null) return null;
    const priced = quote(starting, scooter.id);
    return positiveDetailNumber(priced?.sale) == null ? null : { priced, pack: null };
  }
  const available = selectableBundlePacks(scooter);
  const verifiedModel = scooter.publishedCatalog ? { ...scooter, variants: available } : scooter;
  if (!hasVerifiedPackPrices(verifiedModel)) return null;
  return available.reduce((best, pack) => {
    const price = positiveDetailNumber(pack.price);
    if (price == null) return best;
    const priced = quote(price, scooter.id);
    if (positiveDetailNumber(priced?.sale) == null || (best && priced.sale >= best.priced.sale)) return best;
    return { priced, pack };
  }, null);
}


/** Match the exact card price. Keep unpriced/available rows before sold-out rows. */
export function sortScootersByDisplayedPrice(scooters, quote) {
  return (scooters || []).map((scooter) => ({
    scooter,
    soldOut: scooter?.stock === 'out_of_stock',
    price: lowestAvailableBundle(scooter, quote)?.priced.sale ?? Infinity,
  })).sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || a.price - b.price)
    .map(({ scooter }) => scooter);
}
