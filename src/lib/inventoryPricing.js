import { getScooterVariants } from './scooterVariants.js';

/** Prices from a live inventory row and its effective universal pack catalog. */
export function getInventoryPricingStatus(row) {
  const verifiedBasePrice = Number(row?.price) > 0;
  const effectiveVariants = getScooterVariants({
    id: row?.id,
    price: row?.price,
    variants: Array.isArray(row?.variants) ? row.variants : [],
  });
  const verifiedVariantPrices = effectiveVariants.length > 0
    && effectiveVariants.every((variant) => Number(variant?.price) > 0);

  return {
    pricingOrigin: 'inventory',
    pricingVerified: verifiedBasePrice || verifiedVariantPrices,
    verifiedVariantPrices,
  };
}
