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
