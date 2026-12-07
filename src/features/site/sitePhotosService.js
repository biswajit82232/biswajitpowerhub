/**
 * Site photo slots — cloud-backed via site_settings.photos when Supabase is configured;
 * localStorage used as cache / demo fallback. Files upload to scooter-images storage.
 * Hero URL is also synced to finance_settings.hero_image_url when possible.
 */

import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { saveHeroImage } from '@/features/finance/financeService';
import { resizeImageFile } from '@/lib/resizeImage';
import { withTimeout, FETCH_TIMEOUT_MS, MUTATION_TIMEOUT_MS, UPLOAD_TIMEOUT_MS } from '@/lib/utils';
import { DEFAULT_SITE_PHOTOS, normalizeSitePhotos } from '@/lib/sitePhotos';
import { commitSitePhotos } from '@/lib/sitePhotosPersistence';

// Re-export for existing importers.
export { DEFAULT_SITE_PHOTOS, resizeImageFile };

const LOCAL_KEY = 'bph_site_photos_v1';
const SETTINGS_ROW_ID = 1;

export function readSitePhotos() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return normalizeSitePhotos(raw ? JSON.parse(raw) : null);
  } catch {
    return structuredClone(DEFAULT_SITE_PHOTOS);
  }
}

export function writeSitePhotos(photos) {
  const next = normalizeSitePhotos(photos);
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
  } catch (_) {
    /* ignore */
  }
  return next;
}

/** Load photos: prefer Supabase site_settings.photos, fall back to local. */
export async function loadSitePhotos() {
  const local = readSitePhotos();
  if (!isSupabaseConfigured || !supabase) return local;

  try {
    const { data, error } = await withTimeout(
      supabase.from('site_settings').select('photos').eq('id', SETTINGS_ROW_ID).maybeSingle(),
      FETCH_TIMEOUT_MS,
      'Site photos fetch timed out',
    );

    if (error) {
      // Column may not exist until migration is applied — keep local quietly.
      console.warn('[sitePhotos] cloud load failed:', error.message);
      return local;
    }

    if (data?.photos && typeof data.photos === 'object' && Object.keys(data.photos).length) {
      const merged = normalizeSitePhotos(data.photos);
      writeSitePhotos(merged);
      return merged;
    }
  } catch (e) {
    console.warn('[sitePhotos] cloud load exception:', e?.message || e);
  }

  return local;
}


export async function uploadSitePhotoFile(file, folder = 'site') {
  let uploadFile = file;
  try {
    // Hero: compress for LCP (CDN also serves resized variants on the public site).
    if (folder === 'hero') uploadFile = await resizeImageFile(file, 1280, 720);
    else if (folder.startsWith('gallery') || folder === 'about')
      uploadFile = await resizeImageFile(file, 1200, 800);
    else if (folder.startsWith('model')) uploadFile = await resizeImageFile(file, 800, 600);
  } catch {
    uploadFile = file;
  }

  if (isSupabaseConfigured && supabase) {
    const ext = uploadFile.name.split('.').pop()?.toLowerCase() || 'webp';
    const path = `${folder}/${Date.now()}.${ext}`;
    const { error } = await withTimeout(
      supabase.storage
        .from('scooter-images')
        .upload(path, uploadFile, { upsert: true, contentType: uploadFile.type }),
      UPLOAD_TIMEOUT_MS,
      'Site photo upload timed out',
    );
    if (!error) {
      const { data } = supabase.storage.from('scooter-images').getPublicUrl(path);
      return data.publicUrl;
    }
    throw new Error(error.message || 'Image upload failed');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(uploadFile);
  });
}

/** Upload an already-compressed handover image without retaining its original. */
export async function uploadCustomerHandoverPhoto(file, handoverId) {
  if (!file || !['image/webp', 'image/jpeg'].includes(file.type)) {
    throw new Error('The prepared photo format is not supported. Select the photo again.');
  }
  if (isSupabaseConfigured && supabase) {
    const extension = file.type === 'image/webp' ? 'webp' : 'jpg';
    const id = String(handoverId || globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9_-]/g, '');
    const path = `customer-handovers/${id}.${extension}`;
    const { error } = await withTimeout(
      supabase.storage
        .from('scooter-images')
        .upload(path, file, { upsert: true, contentType: file.type }),
      UPLOAD_TIMEOUT_MS,
      'Customer handover photo upload timed out',
    );
    if (error) throw new Error(error.message || 'Customer handover photo upload failed.');
    const { data } = supabase.storage.from('scooter-images').getPublicUrl(path);
    if (!data?.publicUrl) throw new Error('Photo uploaded, but its public image URL could not be created.');
    return data.publicUrl;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not prepare this photo in demo mode.'));
    reader.readAsDataURL(file);
  });
}

export async function saveSitePhotos(photos) {
  const next = normalizeSitePhotos(photos);
  return commitSitePhotos(next, {
    persistCloud: isSupabaseConfigured && supabase ? async (value) => {
      const payload = { photos: value, updated_at: new Date().toISOString() };
      const { data: updated, error: updateError } = await withTimeout(
        supabase.from('site_settings').update(payload).eq('id', SETTINGS_ROW_ID).select('id'),
        MUTATION_TIMEOUT_MS,
        'Site photos save timed out',
      );
      if (updateError) {
        const missingCol = /photos/i.test(updateError.message || '') || updateError.code === 'PGRST204' || updateError.code === '42703';
        throw new Error(missingCol
          ? 'The site photo settings column is unavailable. No cloud photo changes were saved; apply the existing site photos schema before retrying.'
          : updateError.message || 'Could not save photos to cloud.');
      }
      if (!updated?.length) {
        const { error: insertError } = await withTimeout(
          supabase.from('site_settings').insert({ id: SETTINGS_ROW_ID, photos: value }),
          MUTATION_TIMEOUT_MS,
          'Site photos insert timed out',
        );
        if (insertError) throw new Error(insertError.message || 'Could not save photos to cloud.');
      }
    } : null,
    syncHero: isSupabaseConfigured ? (url) => saveHeroImage(url) : null,
    writeLocal: writeSitePhotos,
  });
}
