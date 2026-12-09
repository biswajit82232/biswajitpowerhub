import { supabase } from '@/lib/supabase';
import { createInFlightRead } from '@/lib/inFlightRead';
import { FETCH_TIMEOUT_MS, withTimeout } from '@/lib/utils';

// Branding, contact info and photos are on the same existing public row.
const siteSettings = createInFlightRead(() => withTimeout(
  supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
  FETCH_TIMEOUT_MS,
  'Site settings fetch timed out',
));

export const readSiteSettingsRow = siteSettings.read;
export const invalidateSiteSettingsRead = siteSettings.invalidate;
