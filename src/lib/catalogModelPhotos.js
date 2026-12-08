export const MAX_CATALOG_MODEL_PHOTOS = 6;
export const MAX_MODEL_PHOTO_BYTES = 8 * 1024 * 1024;
export const MODEL_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const OBJECT_NAME = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.webp$/;
const PATH_PREFIX = '/storage/v1/object/public/scooter-images/inventory/';

export function isModelPhotoSlug(slug) {
  return typeof slug === 'string' && slug.length <= 80 && SLUG.test(slug);
}

export function catalogModelPhotoPath(slug, id) {
  if (!isModelPhotoSlug(slug) || !OBJECT_NAME.test(`${id}.webp`)) {
    throw new Error('Save a valid model slug before choosing photos.');
  }
  return `inventory/${slug}/${id}.webp`;
}

export function isCatalogModelUploadUrl(value, slug) {
  if (typeof value !== 'string' || value.length > 2048 || !isModelPhotoSlug(slug)) return false;
  try {
    const url = new URL(value);
    const prefix = `${PATH_PREFIX}${slug}/`;
    return url.protocol === 'https:' && !url.username && !url.password && !url.search &&
      !url.hash && url.pathname.startsWith(prefix) && OBJECT_NAME.test(url.pathname.slice(prefix.length));
  } catch {
    return false;
  }
}

export function hasValidCatalogModelPhotos(model) {
  if (model.imageUrls === undefined) return true;
  return Array.isArray(model.imageUrls) &&
    model.imageUrls.length <= MAX_CATALOG_MODEL_PHOTOS &&
    new Set(model.imageUrls).size === model.imageUrls.length &&
    model.imageUrls.every((url) => isCatalogModelUploadUrl(url, model.id));
}

// An explicitly empty array means No photo. It must not resurrect a legacy URL.
export function catalogModelPhotoUrls(model) {
  if (model.imageUrls === undefined) return model.imageUrl ? [model.imageUrl] : [];
  return Array.isArray(model.imageUrls)
    ? [...new Set(model.imageUrls.filter((url) => isCatalogModelUploadUrl(url, model.id)))].slice(0, MAX_CATALOG_MODEL_PHOTOS)
    : [];
}

export function scooterPrimaryPhoto(scooter, sitePhoto) {
  const primary = scooter.images?.[0] || null;
  return scooter.publishedCatalog ? primary : sitePhoto || primary;
}

export function modelPhotoFileError(file) {
  if (!MODEL_PHOTO_TYPES.includes(file?.type)) return 'Choose a JPEG, PNG, or WebP photo.';
  if (!file.size) return 'This photo file is empty.';
  if (file.size > MAX_MODEL_PHOTO_BYTES) return 'The original photo must be 8 MB or smaller.';
  return '';
}
