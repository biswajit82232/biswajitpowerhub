/** Real, admin-managed showroom photos only. Model photos are kept on product pages. */
export function getSiteGalleryItems(photos) {
  const candidates = [
    ...(photos?.gallery || []),
    photos?.hero,
    photos?.about,
  ];
  const seen = new Set();
  return candidates.flatMap((item, index) => {
    const photo = typeof item === 'string' ? { url: item } : item;
    const url = String(photo?.url || '').trim();
    if (!url) return [];
    let identity = url;
    try {
      const parsed = new URL(url);
      identity = `${parsed.origin}${parsed.pathname}`;
    } catch {
      // Local previews and data URLs dedupe by their exact stored value.
    }
    if (seen.has(identity)) return [];
    seen.add(identity);
    return [{
      url,
      alt: String(photo.alt || `Biswajit Power Hub showroom photo ${index + 1}, Berhampore`).trim(),
    }];
  });
}
