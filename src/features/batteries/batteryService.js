import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { fetchWithCache, clearCache } from '@/lib/cache';
import { withTimeout, FETCH_TIMEOUT_MS, MUTATION_TIMEOUT_MS } from '@/lib/utils';
import { BATTERIES } from '@/data/batteries';
import { BATTERY_CACHE_KEY, SCOOTER_CACHE_KEY, normalizeBatteryList } from '@/lib/batteryPricing';

const ROW_ID = 1;

function bustBatteryCache() {
  clearCache(BATTERY_CACHE_KEY);
  clearCache(SCOOTER_CACHE_KEY);
  clearCache('scooters');
  clearCache('scooters_v7');
}

/**
 * Shared battery list. Empty on a live shop until someone saves it in admin,
 * so existing hand-typed packs keep their prices.
 * Demo mode (no Supabase) uses the seed list.
 */
export async function getBatteryCatalog() {
  return fetchWithCache(BATTERY_CACHE_KEY, async () => {
    if (!isSupabaseConfigured || !supabase) {
      return BATTERIES.map((battery) => ({ ...battery }));
    }

    const { data, error } = await withTimeout(
      supabase.from('site_settings').select('content').eq('id', ROW_ID).maybeSingle(),
      FETCH_TIMEOUT_MS,
      'Battery list fetch timed out',
    );
    if (error) {
      console.warn('[Batteries] fetch failed:', error.message);
      throw new Error(error.message || 'Could not load batteries');
    }
    const list = data?.content?.batteries;
    if (!Array.isArray(list)) return [];
    return normalizeBatteryList(list);
  }, 60);
}

export async function saveBatteryCatalog(batteries) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Connect Supabase to save batteries.');
  }
  const normalized = normalizeBatteryList(batteries);
  const { data, error } = await withTimeout(
    supabase.from('site_settings').select('content').eq('id', ROW_ID).maybeSingle(),
    FETCH_TIMEOUT_MS,
    'Battery list fetch timed out',
  );
  if (error) throw new Error(error.message || 'Could not load site settings');
  if (!data) throw new Error('Site settings are missing. Finish database setup, then try again.');

  const previous = data.content && typeof data.content === 'object' && !Array.isArray(data.content)
    ? data.content
    : {};
  const { error: updateError } = await withTimeout(
    supabase.from('site_settings').update({
      content: { ...previous, batteries: normalized },
      updated_at: new Date().toISOString(),
    }).eq('id', ROW_ID),
    MUTATION_TIMEOUT_MS,
    'Battery list save timed out',
  );
  if (updateError) throw new Error(updateError.message || 'Could not save batteries');
  bustBatteryCache();
  return normalized;
}
