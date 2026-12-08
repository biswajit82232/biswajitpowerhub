import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SITE_PHOTOS,
  loadSitePhotos,
  readSitePhotos,
  saveSitePhotos as persistPhotos,
} from '@/features/site/sitePhotosService';
import { getFinanceSettings } from '@/features/finance/financeService';
import { createSitePhotosSaveQueue } from '@/lib/sitePhotosPersistence';

const SitePhotosContext = createContext(null);

export function SitePhotosProvider({ children }) {
  // Hydrate from local cache immediately so the hero URL is known before network
  // (cuts LCP resource-load delay on repeat visits).
  const [photos, setPhotos] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_SITE_PHOTOS;
    try {
      return readSitePhotos();
    } catch {
      return DEFAULT_SITE_PHOTOS;
    }
  });
  const [loading, setLoading] = useState(true);
  const photosRef = useRef(photos);
  const saveQueueRef = useRef(null);
  if (!saveQueueRef.current) {
    saveQueueRef.current = createSitePhotosSaveQueue({
      getCurrent: () => photosRef.current,
      setCurrent: (saved) => { photosRef.current = saved; setPhotos(saved); },
      persist: persistPhotos,
    });
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loaded = await loadSitePhotos();
        // The legacy finance hero is only a fallback; don't wait for it
        // when the showroom photo is already configured.
        if (!loaded.hero?.url) {
          try {
            const finance = await getFinanceSettings();
            if (finance?.heroImageUrl) {
              loaded.hero = { ...loaded.hero, url: finance.heroImageUrl };
            }
          } catch {
            /* keep the photo settings */
          }
        }
        if (!cancelled) {
          photosRef.current = loaded;
          setPhotos(loaded);
        }
      } catch {
        /* keep cached / default photos */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const savePhotos = useCallback((update) => saveQueueRef.current(update), []);

  const value = useMemo(
    () => ({
      photos,
      loading,
      savePhotos,
      refresh: async () => {
        const loaded = await loadSitePhotos();
        photosRef.current = loaded;
        setPhotos(loaded);
      },
    }),
    [photos, loading, savePhotos],
  );

  return <SitePhotosContext.Provider value={value}>{children}</SitePhotosContext.Provider>;
}

export function useSitePhotos() {
  const ctx = useContext(SitePhotosContext);
  if (!ctx) {
    return {
      photos: DEFAULT_SITE_PHOTOS,
      loading: false,
      savePhotos: async (p) => p,
      refresh: () => {},
    };
  }
  return ctx;
}
