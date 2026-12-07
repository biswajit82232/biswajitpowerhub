import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SITE, mergeSiteSettings } from '@/config/site';
import { getSiteSettings, saveSiteSettings as persistSiteSettings } from '@/features/site/siteService';
import {
  normalizeScooterBatteryConfig,
  normalizeUniversalPacks,
  setUniversalBatteryState,
} from '@/lib/universalBatteryPacks';

const SiteSettingsContext = createContext(null);

function syncBatteryRegistry(data, hydrated = false) {
  setUniversalBatteryState({
    packs: normalizeUniversalPacks(data?.batteryPacks),
    scooterConfig: normalizeScooterBatteryConfig(data?.scooterBatteryConfig),
    componentPricing: data?.componentPricing || {},
    hydrated,
  });
}

export function SiteSettingsProvider({ children }) {
  const [site, setSite] = useState(() => {
    const initial = mergeSiteSettings({});
    syncBatteryRegistry(initial);
    return initial;
  });
  const [loading, setLoading] = useState(true);
  const [settingsVerified, setSettingsVerified] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await getSiteSettings({ bypassCache: true });
      const isVerified = data?._source === 'supabase';
      syncBatteryRegistry(data, isVerified);
      setSettingsVerified(isVerified);
      setSite(data);
      return data;
    } catch {
      const fallback = mergeSiteSettings({});
      syncBatteryRegistry(fallback);
      setSettingsVerified(false);
      setSite(fallback);
      return fallback;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveSiteSettings = useCallback(async (settings) => {
    const saved = await persistSiteSettings(settings);
    const isVerified = saved?._source === 'supabase';
    syncBatteryRegistry(saved, isVerified);
    setSettingsVerified(isVerified);
    setSite(saved);
    return saved;
  }, []);

  const value = useMemo(
    () => ({ site, loading, settingsVerified, refresh, saveSiteSettings }),
    [site, loading, settingsVerified, refresh, saveSiteSettings],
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
    return { site: SITE, loading: false, settingsVerified: false, refresh: async () => {}, saveSiteSettings: async () => SITE };
  }
  return ctx;
}
