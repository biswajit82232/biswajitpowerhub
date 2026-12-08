const OBJECT_MARKER = '/storage/v1/object/public/';
const RENDER_MARKER = '/storage/v1/render/image/public/';

/** Hero layout hint for the recommended 1200 × 600 upload. Variants preserve source ratio. */
export const HERO_IMAGE = {
  widths: [480, 640, 960, 1280],
  baseWidth: 960,
  baseHeight: 480,
  quality: 58,
  sizes: '(min-width: 768px) 58vw, 100vw',
  /** Default preload / first candidate — mobile-first for Slow 4G LCP. */
  primaryWidth: 480,
};

/**
 * Rewrite a Supabase Storage public URL to the image-render endpoint so the
 * CDN serves a resized (and, for browsers that accept it, webp-converted)
 * variant instead of the full-resolution original.
 *
 * @param {string} src
 * @param {number} [width=800]
 * @param {number} [quality=75]
 * @param {{ height?: number, resize?: 'cover' | 'contain' | 'fill' }} [opts]
 */
export function optimizedImageUrl(src, width = 800, quality = 75, opts = {}) {
  if (!src || typeof src !== 'string') return src;
  if (!src.includes(OBJECT_MARKER)) return src;
  const url = src.replace(OBJECT_MARKER, RENDER_MARKER);
  const params = new URLSearchParams();
  params.set('width', String(Math.round(width)));
  params.set('quality', String(quality));
  if (opts.height) params.set('height', String(Math.round(opts.height)));
  // When both dimensions are known, cover fills the frame (no letterbox padding
  // baked into the CDN file). Width-only keeps original aspect ratio.
  if (opts.resize) params.set('resize', opts.resize);
  else if (opts.height) params.set('resize', 'cover');
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}${params.toString()}`;
}

/** True when the URL points at Supabase Storage (i.e. can be optimized). */
export function isSupabaseStorageUrl(src) {
  return typeof src === 'string' && src.includes(OBJECT_MARKER);
}

/**
 * Responsive hero CDN variants for LCP (srcset + default href).
 * @param {string} src
 */
export function heroImageSources(src) {
  if (!src || !isSupabaseStorageUrl(src)) {
    return { href: src || null, srcSet: null, sizes: HERO_IMAGE.sizes };
  }
  const { widths, quality, sizes, primaryWidth } = HERO_IMAGE;
  const srcSet = widths.map((w) => `${optimizedImageUrl(src, w, quality)} ${w}w`).join(', ');
  const href = optimizedImageUrl(src, primaryWidth, quality);
  return { href, srcSet, sizes };
}
