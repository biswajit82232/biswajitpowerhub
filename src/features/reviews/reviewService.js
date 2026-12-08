import { supabase, isSupabaseConfigured, requirePersistence } from '@/lib/supabase';
import { fetchWithCache, clearCache } from '@/lib/cache';
import { REVIEWS } from '@/data/reviews';
import { compressForUpload } from '@/lib/resizeImage';
import { withTimeout, FETCH_TIMEOUT_MS, MUTATION_TIMEOUT_MS, UPLOAD_TIMEOUT_MS } from '@/lib/utils';

const CACHE_KEY = 'reviews_approved_v4';
const CACHE_TTL = 30;

function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    rating: Number(row.rating),
    review: row.review,
    scooter: row.scooter,
    photo: row.photo_url || '',
    status: row.status,
    featured: row.featured,
    created_at: row.created_at,
  };
}

function bustReviewCache() {
  clearCache(CACHE_KEY);
  clearCache('reviews_approved');
}

async function fileToBase64(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

/**
 * Upload a customer review photo through the rate-limited /api/review-photo proxy.
 * Direct anon Storage inserts are closed; falls back to data URL in demo mode.
 */
export async function uploadReviewPhoto(file) {
  const upload = await compressForUpload(file, 1000, 1000);
  if (isSupabaseConfigured && supabase) {
    try {
      const base64 = await fileToBase64(upload);
      const res = await withTimeout(
        fetch('/api/review-photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64 }),
        }),
        UPLOAD_TIMEOUT_MS,
        'Review photo upload timed out',
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.url) {
        throw new Error(payload?.error || 'Image upload failed');
      }
      return payload.url;
    } catch (e) {
      console.warn('[Storage] Review photo upload exception:', e);
      throw e instanceof Error ? e : new Error('Image upload failed');
    }
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(upload);
  });
}

/** Public: only approved reviews — cached 60s. */
export async function getApprovedReviews() {
  return fetchWithCache(CACHE_KEY, async () => {
    if (!isSupabaseConfigured || !supabase) {
      return [];
    }

    try {
      const { data, error } = await withTimeout(
        supabase
          .from('reviews')
          .select('*')
          .eq('status', 'approved')
          .order('featured', { ascending: false })
          .order('created_at', { ascending: false }),
        FETCH_TIMEOUT_MS,
        'Reviews fetch timed out',
      );

      if (!error) {
        return (data || []).map(fromRow);
      }

      throw new Error(error.message || 'Reviews fetch failed');
    } catch (err) {
      console.warn('[Reviews] Supabase fetch failed:', err.message);
      throw err;
    }
  }, CACHE_TTL).catch(() => []);
}

export async function getFeaturedReviews(limit = 6) {
  const all = await getApprovedReviews();
  const featured = all.filter((r) => r.featured);
  return (featured.length ? featured : all).slice(0, limit);
}

/** Public submission — clears review cache so new count shows after approval. */
export async function submitReview({ name, rating, review, scooter, photo, photoFile }) {
  let photoUrl = photo || null;
  if (photoFile) {
    photoUrl = await uploadReviewPhoto(photoFile);
  }

  if (isSupabaseConfigured && supabase) {
    const { error } = await withTimeout(
      supabase.from('reviews').insert({
        name,
        rating,
        review,
        scooter,
        photo_url: photoUrl,
        status: 'pending',
        featured: false,
      }),
      MUTATION_TIMEOUT_MS,
      'Review submit timed out',
    );
    if (error) throw error;
    return { ok: true };
  }
  requirePersistence('Review');
  await new Promise((r) => setTimeout(r, 600));
  return { ok: true, demo: true };
}

/* ---------- Admin ---------- */

export async function getAllReviews() {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await withTimeout(
      supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      FETCH_TIMEOUT_MS,
      'Admin reviews fetch timed out',
    );
    if (error) throw error;
    return (data || []).map(fromRow);
  }
  return REVIEWS;
}

export async function setReviewStatus(id, status) {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured.');
  const { error } = await withTimeout(
    supabase.from('reviews').update({ status }).eq('id', id),
    MUTATION_TIMEOUT_MS,
    'Review status update timed out',
  );
  if (error) throw error;
  bustReviewCache();
}

export async function setReviewFeatured(id, featured) {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured.');
  const { error } = await withTimeout(
    supabase.from('reviews').update({ featured }).eq('id', id),
    MUTATION_TIMEOUT_MS,
    'Review featured update timed out',
  );
  if (error) throw error;
  bustReviewCache();
}

export async function setReviewPhoto(id, photoFile) {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured.');
  const photoUrl = await uploadReviewPhoto(photoFile);
  const { error } = await withTimeout(
    supabase.from('reviews').update({ photo_url: photoUrl }).eq('id', id),
    MUTATION_TIMEOUT_MS,
    'Review photo save timed out',
  );
  if (error) throw error;
  bustReviewCache();
  return photoUrl;
}

export async function clearReviewPhoto(id) {
  if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured.');
  const { error } = await withTimeout(
    supabase.from('reviews').update({ photo_url: null }).eq('id', id),
    MUTATION_TIMEOUT_MS,
    'Review photo clear timed out',
  );
  if (error) throw error;
  bustReviewCache();
}
