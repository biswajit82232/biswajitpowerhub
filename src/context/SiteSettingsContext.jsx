import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SITE, mergeSiteSettings } from '@/config/site';
import { getSiteSettings, saveSiteSettings as persistSiteSettings } from '@/features/site/siteService';
import {
  normalizeScooterBatteryConfig,
  normalizeUniversalPacks,
  setUniversalBatteryState,
} from '@/lib/universalBatteryPacks';

const SiteSettingsContext = createContext(null);

function syncBatteryRegistry(data) {
  setUniversalBatteryState({
    packs: normalizeUniversalPacks(data?.batteryPacks),
    scooterConfig: normalizeScooterBatteryConfig(data?.scooterBatteryConfig),
  });
}

export function SiteSettingsProvider({ children }) {
  const [site, setSite] = useState(() => {
    const initial = mergeSiteSettings({});
    syncBatteryRegistry(initial);
    return initial;
  });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getSiteSettings({ bypassCache: true });
      syncBatteryRegistry(data);
      setSite(data);
    } catch {
      const fallback = mergeSiteSettings({});
      syncBatteryRegistry(fallback);
      setSite(fallback);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveSiteSettings = useCallback(async (settings) => {
    const saved = await persistSiteSettings(settings);
    syncBatteryRegistry(saved);
    setSite(saved);
    return saved;
  }, []);

  const value = useMemo(
    () => ({ site, loading, refresh, saveSiteSettings }),
    [site, loading, refresh, saveSiteSettings],
  );

  return (
    <SiteSettingsContext.Provider value={value}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    return { site: SITE, loading: false, refresh: async () => {}, saveSiteSettings: async () => SITE };
  }
  return ctx;
}
