import { getScooterVariants, getStartingPrice } from './scooterVariants.js';
import { isComponentPricingForScooter, isUniversalBatteryStateHydrated } from './universalBatteryPacks.js';

/** Return only prices whose source is the current inventory/pack catalog. */
export function getVerifiedStartingPrice(scooter) {
  if (!scooter || !isUniversalBatteryStateHydrated()) return null;
  const variants = getScooterVariants(scooter);
  if (isComponentPricingForScooter(scooter.id) && !variants.length) return null;

  // A database inventory row remains a trusted source after SiteSettingsProvider
  // hydrates the universal catalog. Do not trust the verification snapshot made
  // when that inventory row was fetched: catalog packs may arrive later.
  if (scooter.pricingOrigin === 'inventory') {
    if (variants.length) {
      if (!variants.every((variant) => Number(variant?.price) > 0)) return null;
      const price = getStartingPrice(scooter);
      return Number.isFinite(price) && price > 0 ? price : null;
    }
    const price = Number(scooter.price);
    return Number.isFinite(price) && price > 0 ? price : null;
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
  if (!isUniversalBatteryStateHydrated()) return false;
  if (isComponentPricingForScooter(scooter?.id) && !getScooterVariants(scooter).length) return false;
  if (scooter?.pricingOrigin === 'inventory') {
    const variants = getScooterVariants(scooter);
    return variants.length > 0 && variants.every((variant) => Number(variant?.price) > 0);
  }
  return Boolean(
    scooter?.verifiedVariantPrices === true
    && getScooterVariants(scooter).every((variant) => Number(variant?.price) > 0),
  );
}

export function isPricingVerified(scooter) {
  return getVerifiedStartingPrice(scooter) != null;
}
