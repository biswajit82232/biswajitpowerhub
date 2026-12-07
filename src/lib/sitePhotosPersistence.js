/** Commit remote settings before caching locally so cloud failures stay retryable. */
export async function commitSitePhotos(next, { persistCloud, syncHero, writeLocal }) {
  if (persistCloud) await persistCloud(next);
  if (syncHero) {
    try {
      await syncHero(next.hero?.url || null);
    } catch (error) {
      // The main site_settings.photos record is canonical; Finance hero sync is a legacy fallback.
      console.warn('[sitePhotos] legacy hero sync failed:', error?.message || error);
    }
  }
  return writeLocal(next);
}

export function createSitePhotosSaveQueue({ getCurrent, setCurrent, persist }) {
  let queue = Promise.resolve();
  return (update) => {
    const result = queue.then(async () => {
      const current = getCurrent();
      const next = typeof update === 'function' ? update(current) : update;
      const saved = await persist(next);
      setCurrent(saved);
      return saved;
    });
    queue = result.catch(() => {});
    return result;
  };
}
