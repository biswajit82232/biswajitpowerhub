/** Helpers for scooter model variants (Standard / Lithium Pro). */

import { parseCapacityParts } from './battery.js';
import { isComponentPricingForScooter, resolveVariantsFromCatalog } from './universalBatteryPacks.js';

export function getScooterVariants(scooter) {
  const fromCatalog = resolveVariantsFromCatalog(scooter);
  if (Array.isArray(fromCatalog)) return fromCatalog;
  return Array.isArray(scooter?.variants) ? scooter.variants : [];
}

/** Keep a chooser visible when a URL points to a pack removed from the live catalog. */
export function shouldShowVariantSelector(scooter, selectedId) {
  const variants = getScooterVariants(scooter);
  if (variants.length > 1) return true;
  return Boolean(selectedId) && !variants.some((variant) => variant.id === selectedId);
}

/** Preserve valid links and stale published choices until the visitor acts. */
export function resolveInitialVariantId(scooter, initialVariantId) {
  const variants = getScooterVariants(scooter);
  if (initialVariantId && variants.some((variant) => variant.id === initialVariantId)) return initialVariantId;
  if (scooter?.publishedCatalog && initialVariantId) return initialVariantId;
  return variants[0]?.id ?? null;
}

/** True when the model has more than one buyable battery pack. */
export function hasMultipleVariants(scooter) {
  return getScooterVariants(scooter).length > 1;
}

/** @deprecated Prefer hasMultipleVariants for chooser UI. Kept for pack presence checks. */
export function hasVariants(scooter) {
  return getScooterVariants(scooter).length > 0;
}

function positivePrices(variants) {
  return (variants || [])
    .map((v) => Number(v?.price))
    .filter((p) => Number.isFinite(p) && p > 0);
}

export function getStartingPrice(scooter) {
  const variants = getScooterVariants(scooter);
  if (scooter?.publishedCatalog === true) {
    const prices = positivePrices(variants);
    return prices.length ? Math.min(...prices) : 0;
  }
  if (isComponentPricingForScooter(scooter?.id)) {
    if (!variants.length || variants.some((variant) => !(Number(variant?.price) > 0))) return 0;
    return Math.min(...variants.map((variant) => Number(variant.price)));
  }
  const priced = positivePrices(variants);
  if (priced.length) return Math.min(...priced);
  const base = Number(scooter?.price);
  return Number.isFinite(base) && base > 0 ? base : 0;
}

export function getVariantById(scooter, variantId) {
  const variants = getScooterVariants(scooter);
  if (!variants.length) return null;
  if (variantId == null || variantId === '') return variants[0];
  return variants.find((v) => v.id === variantId) || null;
}

/** Merge base scooter with a selected variant for display / EMI / enquiries. */
export function withVariant(scooter, variantId) {
  if (!scooter) return null;
  const variant = getVariantById(scooter, variantId);
  if (!variant) {
    // A selected id that is not part of a newly published catalog must never
    // quietly turn into another battery quote (or the legacy/base price).
    if (scooter.publishedCatalog === true && variantId != null && variantId !== '') {
      return {
        ...scooter,
        price: null,
        selectedVariant: null,
        askPrice: true,
        pricingVerified: false,
        invalidVariantSelection: true,
      };
    }
    return scooter;
  }

  return {
    ...scooter,
    price: variant.price,
    batteryType: variant.batteryType ?? scooter.batteryType,
    batteryCapacity: variant.batteryCapacity ?? scooter.batteryCapacity,
    batteryWarranty: variant.batteryWarranty ?? scooter.batteryWarranty,
    range: variant.range ?? scooter.range,
    realRangeFactor: variant.realRangeFactor ?? scooter.realRangeFactor,
    selectedVariant: variant,
  };
}

export function formatPriceRange(scooter, formatINR) {
  const variants = getScooterVariants(scooter);
  const priced = positivePrices(variants);
  if (scooter?.publishedCatalog === true && !priced.length) return null;
  if (priced.length < 2) return formatINR(getStartingPrice(scooter));
  const min = Math.min(...priced);
  const max = Math.max(...priced);
  if (min === max) return formatINR(min);
  return `${formatINR(min)} – ${formatINR(max)}`;
}

/** e.g. "50–65 km" across Standard / Lithium Pro */
export function formatRangeRange(scooter) {
  const variants = getScooterVariants(scooter);
  if (scooter?.publishedCatalog === true && !variants.length) return '—';
  if (variants.length < 2) return `${scooter.range ?? variants[0]?.range ?? 0} km`;
  const ranges = variants
    .map((v) => Number(v.range ?? scooter.range))
    .filter((n) => Number.isFinite(n));
  if (!ranges.length) return '—';
  const min = Math.min(...ranges);
  const max = Math.max(...ranges);
  if (min === max) return `${min} km`;
  return `${min}–${max} km`;
}

/** e.g. "48V · 24Ah / 40Ah" instead of "48V / 24Ah / 48V / 40Ah" */
export function formatBatteryCapacityRange(scooter) {
  const variants = getScooterVariants(scooter);
  const capacities = variants.length
    ? variants.map((v) => v.batteryCapacity ?? scooter.batteryCapacity).filter(Boolean)
    : [scooter.batteryCapacity].filter(Boolean);

  if (!capacities.length) return '—';

  const parsed = capacities.map(parseCapacityParts).filter(Boolean);
  if (parsed.length === capacities.length) {
    const voltages = [...new Set(parsed.map((p) => p.voltage))];
    const ahs = [...new Set(parsed.map((p) => p.ah))].sort((a, b) => a - b);
    if (voltages.length === 1) {
      return ahs.length === 1
        ? `${voltages[0]}V · ${ahs[0]}Ah`
        : `${voltages[0]}V · ${ahs.map((a) => `${a}Ah`).join(' / ')}`;
    }
  }

  const unique = [...new Set(capacities)];
  if (unique.length === 1) return unique[0].replace(/\s*\/\s*/, ' · ');
  return unique.join(' / ');
}

/** Cheapest battery pack with a positive price (starting option). */
export function getCheapestVariant(scooter) {
  const variants = getScooterVariants(scooter);
  const priced = variants.filter((v) => {
    const p = Number(v.price);
    return Number.isFinite(p) && p > 0;
  });
  if (!priced.length) return variants[0] || null;
  return priced.reduce((a, b) => (Number(a.price) <= Number(b.price) ? a : b));
}

/** e.g. "Standard / Lithium Pro" from real pack names */
export function formatVariantNames(scooter, separator = ' / ') {
  const variants = getScooterVariants(scooter);
  const labels = variants
    .map((v) => v.name || v.batteryType?.replace(/\s*battery\s*/i, '').trim())
    .filter(Boolean);
  if (labels.length) return labels.join(separator);
  return null;
}

/** e.g. "Standard / Lithium Pro" */
export function formatBatteryTypeRange(scooter) {
  const variants = getScooterVariants(scooter);
  if (variants.length >= 2) {
    const labels = formatVariantNames(scooter);
    if (labels) return labels;
  }
  return variants[0]?.batteryType ?? scooter.batteryType ?? '—';
}

/** Distinct variant values joined for compare rows (battery, type, etc.) */
export function formatVariantSpec(scooter, key) {
  if (key === 'batteryCapacity') return formatBatteryCapacityRange(scooter);
  if (key === 'batteryType') return formatBatteryTypeRange(scooter);

  const variants = getScooterVariants(scooter);
  if (variants.length < 2) {
    return variants[0]?.[key] ?? scooter[key] ?? '—';
  }
  const values = [...new Set(
    variants.map((v) => v[key] ?? scooter[key]).filter(Boolean),
  )];
  if (!values.length) return '—';
  if (values.length === 1) return values[0];
  return values.join(' / ');
}

export function normalizeScooter(scooter) {
  if (!scooter) return scooter;
  if (scooter.verifiedVariantPrices === false) return scooter;
  const base = getCheapestVariant(scooter);
  if (!base) return scooter;
  const price = Number(base.price);
  return {
    ...scooter,
    price: Number.isFinite(price) && price > 0 ? price : scooter.price,
    batteryType: base.batteryType ?? scooter.batteryType,
    batteryCapacity: base.batteryCapacity ?? scooter.batteryCapacity,
    batteryWarranty: base.batteryWarranty ?? scooter.batteryWarranty,
    range: base.range ?? scooter.range,
  };
}

/** Pick the variant with the longest range (for range/suitability estimates). */
export function getMaxRangeVariant(scooter) {
  const variants = getScooterVariants(scooter);
  if (!variants.length) return null;
  return variants.reduce((a, b) => ((Number(a.range) || 0) >= (Number(b.range) || 0) ? a : b));
}
