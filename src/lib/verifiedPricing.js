import { getScooterVariants, getStartingPrice } from './scooterVariants.js';
import { isComponentPricingForScooter, isUniversalBatteryStateHydrated } from './universalBatteryPacks.js';

/** Convert complete catalog prices to quote inputs without guessing a price for a missing pack. */
export function resolveVerifiedListPrices({ price, variants, componentPricingMode = false } = {}) {
  if (Array.isArray(variants) && variants.length) {
    const amounts = variants.map((variant) => Number(variant?.price));
    return amounts.every((amount) => Number.isFinite(amount) && amount > 0) ? amounts : [];
  }
  if (componentPricingMode) return [];
  const base = Number(price);
  return Number.isFinite(base) && base > 0 ? [base] : [];
}

/** Return only prices whose source is the current inventory/pack catalog. */
export function getVerifiedStartingPrice(scooter) {
  if (!scooter || scooter.invalidVariantSelection === true) return null;
  if (scooter.publishedCatalog === true) {
    const variants = getScooterVariants(scooter);
    const amounts = resolveVerifiedListPrices({ variants, componentPricingMode: true });
    return amounts.length ? Math.min(...amounts) : null;
  }
  if (!isUniversalBatteryStateHydrated()) return null;
  const variants = getScooterVariants(scooter);
  if (isComponentPricingForScooter(scooter.id) && !variants.length) return null;

  // A database inventory row remains a trusted source after SiteSettingsProvider
  // hydrates the universal catalog. Do not trust the verification snapshot made
  // when that inventory row was fetched: catalog packs may arrive later.
  if (scooter.pricingOrigin === 'inventory') {
    const amounts = resolveVerifiedListPrices({
      price: scooter.price,
      variants,
      componentPricingMode: isComponentPricingForScooter(scooter.id),
    });
    return amounts.length ? Math.min(...amounts) : null;
  }

  if (scooter.pricingVerified !== true) return null;
  if (variants.length) {
    if (scooter.verifiedVariantPrices !== true) return null;
    const price = getStartingPrice(scooter);
    return Number.isFinite(price) && price > 0 ? price : null;
  }
  const price = Number(scooter.price);
  return Number.isFinite(price) && price > 0 ? price : null;
}

export function hasVerifiedPackPrices(scooter) {
  if (scooter?.invalidVariantSelection === true) return false;
  if (scooter?.publishedCatalog === true) {
    const variants = getScooterVariants(scooter);
    return variants.length > 0 && resolveVerifiedListPrices({ variants }).length > 0;
  }
  if (!isUniversalBatteryStateHydrated()) return false;
  if (isComponentPricingForScooter(scooter?.id) && !getScooterVariants(scooter).length) return false;
  if (scooter?.pricingOrigin === 'inventory') {
    const variants = getScooterVariants(scooter);
    return variants.length > 0 && resolveVerifiedListPrices({ variants }).length > 0;
  }
  return Boolean(
    scooter?.verifiedVariantPrices === true
    && getScooterVariants(scooter).every((variant) => Number(variant?.price) > 0),
  );
}

export function isPricingVerified(scooter) {
  return getVerifiedStartingPrice(scooter) != null;
}
