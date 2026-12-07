import { getScooterVariants, getStartingPrice } from './scooterVariants.js';

/** Return only prices whose source is the current inventory/pack catalog. */
export function getVerifiedStartingPrice(scooter) {
  if (!scooter || scooter.pricingVerified !== true) return null;
  const variants = getScooterVariants(scooter);
  if (variants.length) {
    if (scooter.verifiedVariantPrices !== true) return null;
    const price = getStartingPrice(scooter);
    return Number.isFinite(price) && price > 0 ? price : null;
  }
  const price = Number(scooter.price);
  return Number.isFinite(price) && price > 0 ? price : null;
}

export function hasVerifiedPackPrices(scooter) {
  return Boolean(
    scooter?.verifiedVariantPrices === true
    && getScooterVariants(scooter).every((variant) => Number(variant?.price) > 0),
  );
}
