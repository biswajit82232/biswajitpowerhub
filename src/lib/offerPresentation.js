import { filterCurrentOffers } from './offerValidity.js';
import { AMOUNT_MODE, STICKER_MODE, normalizeSaleAmount, normalizeSalePercent } from './salePrice.js';

const MILLIS_PER_DAY = 24 * 60 * 60 * 1000;
const IST_OFFSET = (5 * 60 + 30) * 60 * 1000;
const EXPLICIT_DISCOUNT = /^(?:up to\s+)?(?:₹\s*)?([0-9][0-9,.]*)\s*(%?)\s*(?:off|ছাড়|ছাড়)$/i;

/** Only add discount treatment when published terms explicitly describe a reduction. */
export function hasOfferDiscount(offer) {
  if (offer?.kind === 'free_with_purchase') return false;
  if (offer?.kind === 'scooter_sale') {
    if (offer.discountMode === STICKER_MODE) return false;
    if (!offer.scooterIds?.length) return false;
    return offer.discountMode === AMOUNT_MODE
      ? normalizeSaleAmount(offer.discountAmount) != null
      : normalizeSalePercent(offer.discountPercent) != null;
  }
  // A plain number, coupon, gift or cashback is not a verified purchase discount.
  const terms = String(offer?.discountText || '').trim().replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
  const match = terms.match(EXPLICIT_DISCOUNT);
  const value = match ? Number(match[1].replace(/,/g, '')) : 0;
  return value > 0 && (match?.[2] === '%' ? value <= 100 : terms.includes('₹'));
}

export function currentPublicOffers(offers, now) {
  return filterCurrentOffers(offers, now).filter((offer) => offer?.id != null);
}

export function millisUntilNextShowroomDay(now = Date.now()) {
  return MILLIS_PER_DAY - ((now + IST_OFFSET) % MILLIS_PER_DAY);
}

export function offerMotionLabel(locale) {
  return locale === 'bn' ? 'অফারের অ্যানিমেশন থামান' : 'Pause offer animation';
}
