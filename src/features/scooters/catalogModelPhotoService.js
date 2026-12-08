import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { withTimeout, UPLOAD_TIMEOUT_MS } from '../../lib/utils.js';
import { compressHandoverImage } from '../../lib/compressHandoverImage.js';
import { catalogModelPhotoPath, isCatalogModelUploadUrl, modelPhotoFileError } from '../../lib/catalogModelPhotos.js';

export function createCatalogModelPhotoUploader(client, {
  prepare = (source) => compressHandoverImage(source, { types: ['image/webp'], preserveAlpha: true }),
  uuid = () => crypto.randomUUID(),
} = {}) {
  return async (source, slug) => {
    const issue = modelPhotoFileError(source);
    if (issue) throw new Error(issue);
    if (!client) throw new Error('Photo storage is unavailable. Sign into the connected Admin workspace and try again.');
    const path = catalogModelPhotoPath(slug, uuid());
    const { file } = await prepare(source);
    if (file?.type !== 'image/webp' || !file.size || file.size > 450 * 1024) {
      throw new Error('This photo could not be prepared as a small WebP. Try another file or browser.');
    }
    const bucket = client.storage.from('scooter-images');
    const { error } = await withTimeout(
      bucket.upload(path, file, { upsert: false, contentType: 'image/webp' }),
      UPLOAD_TIMEOUT_MS,
      'Photo upload timed out. Try that file again.',
    );
    if (error) throw new Error('Photo storage rejected this file. Check your Admin session and try again.');
    const { data } = bucket.getPublicUrl(path);
    if (!isCatalogModelUploadUrl(data?.publicUrl, slug)) throw new Error('The photo uploaded, but storage did not return a usable image URL.');
    return data.publicUrl;
  };
}

export const uploadCatalogModelPhoto = createCatalogModelPhotoUploader(isSupabaseConfigured ? supabase : null);
