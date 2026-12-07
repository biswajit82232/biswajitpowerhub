function showroomDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

/** Active flag plus inclusive start/end showroom dates. Dates are interpreted in India time. */
export function isOfferCurrentlyActive(offer, now = new Date()) {
  if (!offer?.active) return false;
  const today = showroomDate(now);
  const startsOn = String(offer.startsOn || '').slice(0, 10);
  const endsOn = String(offer.endsOn || '').slice(0, 10);
  if (startsOn && startsOn > today) return false;
  if (endsOn && endsOn < today) return false;
  return true;
}

export function filterCurrentOffers(offers, now = new Date()) {
  return (offers || []).filter((offer) => isOfferCurrentlyActive(offer, now));
}

export function getHomepageHeroOffers(offers) {
  return (offers || []).filter((offer) => offer?.showOnHero !== false);
}
