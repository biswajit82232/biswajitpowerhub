/**
 * Product IDs that are ready for Google indexing (unique titles + prerender + sitemap).
 * Other models are indexable once live inventory provides a substantive description.
 */
export const SEO_READY_SCOOTER_IDS = ['activa', 'single-light', 'double-light', 'zoom'];

/** Use the same criteria for the sitemap, built page and hydrated product details. */
export function isScooterIndexable(scooter) {
  return Boolean(scooter?.id && (
    scooter.publishedCatalog === true ||
    SEO_READY_SCOOTER_IDS.includes(scooter.id) ||
    String(scooter.description || '').trim().length >= 40
  ));
}

/** Accessory detail needs a genuine, substantive description in its active catalog. */
export function isAccessoryIndexable(accessory) {
  return Boolean(accessory?.id && String(accessory.description || '').trim().length >= 40);
}
