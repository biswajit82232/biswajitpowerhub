export const OFFER_IMAGE_EXTENSIONS = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
});
export const OFFER_IMAGE_ACCEPT = Object.keys(OFFER_IMAGE_EXTENSIONS).join(',');
export const MAX_OFFER_IMAGE_BYTES = 10 * 1024 * 1024;

/** Match the existing showroom image bucket before decoding or writing anything. */
export function assertOfferImageFile(file) {
  if (!file || !Object.hasOwn(OFFER_IMAGE_EXTENSIONS, file.type)) {
    throw new Error('Choose a JPG, PNG, WebP or GIF image.');
  }
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_OFFER_IMAGE_BYTES) {
    throw new Error('Choose a non-empty image no larger than 10 MB.');
  }
}

/** Omitted means leave the current photo alone; an empty field explicitly removes it. */
export function offerImageColumns({ imageUrl }) {
  if (typeof imageUrl !== 'string') return {};
  return { image_url: imageUrl.trim() };
}
