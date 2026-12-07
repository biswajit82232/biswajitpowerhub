/** Percent-off sale on selected scooters. List prices stay in inventory; this only quotes them. */

import { formatINR } from './utils.js';
import { getScooterVariants, getStartingPrice } from './scooterVariants.js';

export const SCOOTER_SALE_KIND = 'scooter_sale';
export const MIN_SALE_PERCENT = 1;
export const MAX_SALE_PERCENT = 90;
export const SMART_TECHNIQUE = 'smart';
export const EXACT_TECHNIQUE = 'exact';
export const PERCENT_MODE = 'percent';
export const AMOUNT_MODE = 'amount';
export const STICKER_MODE = 'sticker';

export function normalizeSalePercent(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < MIN_SALE_PERCENT || n > MAX_SALE_PERCENT) return null;
  return n;
}

export function parseScooterIds(value) {
  const raw = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.replace(/[{}]/g, '').split(',')
      : [];
  return [...new Set(raw.map((id) => String(id).trim()).filter(Boolean))];
}

export function normalizePriceTechnique(value) {
  return value === EXACT_TECHNIQUE ? EXACT_TECHNIQUE : SMART_TECHNIQUE;
}

export function normalizeDiscountMode(value) {
  if (value === AMOUNT_MODE || value === STICKER_MODE) return value;
  return PERCENT_MODE;
}

/** Whole rupees taken off the list price. */
export function normalizeSaleAmount(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 1 || n > 5000000) return null;
  return n;
}

/** Customer prices keyed by scooter id. */
export function parseSalePrices(value) {
  const raw = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const out = {};
  for (const [id, price] of Object.entries(raw)) {
    const key = String(id).trim();
    const n = Math.round(Number(price));
    if (!key || !Number.isFinite(n) || n <= 0) continue;
    out[key] = n;
  }
  return out;
}

/** Nearest rupee. 10% off ₹45,000 is ₹40,500. This is the ceiling the customer can be charged. */
export function roundSalePrice(listPrice, percent) {
  const price = Number(listPrice);
  const pct = Number(percent);
  if (!Number.isFinite(price) || price <= 0) return 0;
  if (!Number.isFinite(pct) || pct <= 0) return Math.round(price);
  const clamped = Math.min(MAX_SALE_PERCENT, Math.max(0, pct));
  return Math.max(0, Math.round((price * (100 - clamped)) / 100));
}

/**
 * How far a smart price may sit under the exact percent.
 * Caps the extra cut at ₹999 and about 1.5% of the list price.
 */
export function charmBudget(listPrice) {
  const list = Math.max(0, Math.round(Number(listPrice) || 0));
  return Math.min(999, Math.max(100, Math.round(list * 0.015)));
}

/**
 * Showroom endings (…999 / …499) at or below `ceiling`.
 * Returns the highest one inside the extra-discount budget, or the ceiling itself.
 */
export function smartSalePrice(listPrice, percent) {
  const list = Math.max(0, Math.round(Number(listPrice) || 0));
  const exact = roundSalePrice(list, percent);
  if (exact <= 0 || exact >= list) return exact;

  const floor = exact - charmBudget(list);
  let best = null;
  const startK = Math.floor(exact / 1000) + 1;
  for (let k = startK; k >= Math.max(0, startK - 3); k -= 1) {
    for (const ending of [999, 499]) {
      const price = k * 1000 + ending - 1000;
      if (price <= 0 || price > exact || price < floor || price >= list) continue;
      if (best == null || price > best) best = price;
    }
  }
  return best ?? exact;
}

export function isScooterSale(offer) {
  if (offer?.kind !== SCOOTER_SALE_KIND || offer.active === false) return false;
  const ids = parseScooterIds(offer.scooterIds);
  if (!ids.length) return false;
  const mode = normalizeDiscountMode(offer.discountMode);
  if (mode === AMOUNT_MODE) return normalizeSaleAmount(offer.discountAmount) != null;
  if (mode === STICKER_MODE) {
    const prices = parseSalePrices(offer.salePrices);
    return ids.some((id) => prices[id] > 0);
  }
  return normalizeSalePercent(offer.discountPercent) != null;
}

/**
 * Best active sale for one scooter. Highest percent wins.
 * A tie keeps the earlier sort order.
 */
function pricedFrom(list, salePrice, exact, percent, technique, sale) {
  const empty = {
    list,
    sale: list,
    exact: list,
    onSale: false,
    percent: 0,
    effectivePercent: 0,
    saved: 0,
    extraSaved: 0,
    technique: null,
    offer: null,
  };
  const onSale = salePrice < list && salePrice > 0;
  if (!onSale) return { ...empty, exact, technique };
  const saved = list - salePrice;
  return {
    list,
    sale: salePrice,
    exact,
    onSale: true,
    percent,
    effectivePercent: Math.floor((saved / list) * 100),
    saved,
    extraSaved: Math.max(0, exact - salePrice),
    technique,
    offer: sale,
  };
}

export function saleForScooter(scooterId, offers, listPrice, anchorList) {
  if (scooterId == null || scooterId === '') return null;
  const id = String(scooterId);
  const matches = (offers || []).filter(
    (offer) => isScooterSale(offer) && parseScooterIds(offer.scooterIds).includes(id),
  );
  if (!matches.length) return null;
  if (listPrice == null || listPrice === '') {
    matches.sort((a, b) => {
      const byPercent = Number(b.discountPercent) - Number(a.discountPercent);
      if (byPercent) return byPercent;
      const smartFirst = (offer) => (normalizePriceTechnique(offer.priceTechnique) === SMART_TECHNIQUE ? 0 : 1);
      const byTechnique = smartFirst(a) - smartFirst(b);
      if (byTechnique) return byTechnique;
      return (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0);
    });
    return matches[0];
  }

  const anchor = Number(anchorList) > 0 ? Number(anchorList) : Number(listPrice);
  let best = null;
  let bestSale = Infinity;
  for (const offer of matches) {
    const quote = quotePrice(listPrice, offer, { anchorList: anchor, scooterId: id });
    if (!quote.onSale) continue;
    const order = Number(offer.sortOrder) || 0;
    const bestOrder = best ? Number(best.sortOrder) || 0 : Infinity;
    if (quote.sale < bestSale || (quote.sale === bestSale && order < bestOrder)) {
      best = offer;
      bestSale = quote.sale;
    }
  }
  return best;
}

export function quotePrice(listPrice, sale, options = {}) {
  const list = Math.max(0, Math.round(Number(listPrice) || 0));
  const empty = pricedFrom(list, list, list, 0, null, null);
  if (!sale) return empty;

  const mode = normalizeDiscountMode(sale.discountMode);
  if (mode === AMOUNT_MODE) {
    const amount = normalizeSaleAmount(sale.discountAmount);
    if (!amount || amount >= list) return empty;
    return pricedFrom(list, list - amount, list - amount, Math.floor((amount / list) * 100), null, sale);
  }

  if (mode === STICKER_MODE) {
    const prices = parseSalePrices(sale.salePrices);
    const scooterId = options.scooterId != null
      ? String(options.scooterId)
      : parseScooterIds(sale.scooterIds)[0];
    const sticker = scooterId ? prices[scooterId] : null;
    const anchor = Math.max(0, Math.round(Number(options.anchorList) || list));
    if (!sticker || sticker >= anchor) return empty;
    const cut = anchor - sticker;
    return pricedFrom(list, list - cut, list - cut, Math.floor((cut / list) * 100), null, sale);
  }

  const percent = normalizeSalePercent(sale.discountPercent);
  if (!percent) return empty;
  const technique = normalizePriceTechnique(sale.priceTechnique);
  const exact = roundSalePrice(list, percent);
  const salePrice = technique === EXACT_TECHNIQUE ? exact : smartSalePrice(list, percent);
  return pricedFrom(list, salePrice, exact, percent, technique, sale);
}

/**
 * Biggest rupee saving on the starting pack, among scooters a customer can buy.
 * Needs two or more sale models — a single discounted scooter is not labelled best.
 */
export function bestDealScooterId(scooters, offers) {
  const ranked = (scooters || [])
    .filter((scooter) => scooter && scooter.stock !== 'out_of_stock')
    .map((scooter) => ({ id: String(scooter.id), quote: quoteStartingPrice(scooter, offers) }))
    .filter((row) => row.quote.onSale)
    .sort((a, b) => b.quote.saved - a.quote.saved || a.quote.sale - b.quote.sale);
  if (ranked.length < 2) return null;
  return ranked[0].id;
}

export function quoteScooterPrice(listPrice, scooterId, offers, scooter) {
  const anchor = scooter ? getStartingPrice(scooter) : Number(listPrice) || 0;
  const sale = saleForScooter(scooterId, offers, listPrice, anchor);
  return quotePrice(listPrice, sale, { anchorList: anchor, scooterId });
}

/** Starting-pack quote, including variants. */
export function quoteStartingPrice(scooter, offers) {
  return quoteScooterPrice(getStartingPrice(scooter), scooter?.id, offers, scooter);
}

/**
 * Min–max across battery packs.
 * Returns formatted sale and list spans plus whether any pack is discounted.
 */
export function describePriceRange(scooter, offers) {
  const variants = getScooterVariants(scooter);
  const lists = variants.length
    ? variants.map((variant) => Number(variant.price) || 0)
    : [getStartingPrice(scooter)];
  const quoted = lists.map((price) => quoteScooterPrice(price, scooter?.id, offers, scooter));
  const onSale = quoted.some((quote) => quote.onSale);
  const span = (pick) => {
    const values = quoted.map(pick);
    const min = Math.min(...values);
    const max = Math.max(...values);
    return {
      min,
      max,
      text: min === max ? formatINR(min) : `${formatINR(min)} – ${formatINR(max)}`,
    };
  };
  return {
    onSale,
    percent: onSale ? quoted.find((quote) => quote.onSale)?.percent || 0 : 0,
    sale: span((quote) => quote.sale),
    list: span((quote) => quote.list),
  };
}
