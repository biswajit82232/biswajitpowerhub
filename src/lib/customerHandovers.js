import { dataUrlToFile } from './compressHandoverImage.js';

const DRAFTS_KEY = 'bph_customer_handovers_drafts_v1';

export function splitCustomerHandovers(items = []) {
  const seenPublished = new Set();
  const seenDrafts = new Set();
  const normalized = (Array.isArray(items) ? items : []).flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const imageUrl = String(item.imageUrl || '').trim();
    const modelId = String(item.modelId || '').trim();
    if (!imageUrl || !modelId) return [];
    const width = Math.max(1, Math.round(Number(item.width) || 1));
    const height = Math.max(1, Math.round(Number(item.height) || 1));
    let identity = imageUrl;
    try {
      const parsed = new URL(imageUrl);
      identity = `${parsed.origin}${parsed.pathname}`;
    } catch {
      // Device-local data URL fixtures compare by exact value.
    }
    const seen = item.published === true ? seenPublished : seenDrafts;
    if (seen.has(identity)) return [];
    seen.add(identity);
    return [{
      id: String(item.id || `${modelId}-${imageUrl}`),
      imageUrl,
      modelId,
      modelName: String(item.modelName || modelId).trim().slice(0, 80),
      caption: String(item.caption || '').trim().slice(0, 120),
      width,
      height,
      published: item.published === true,
      createdAt: item.createdAt || null,
    }];
  });
  return {
    published: normalized.filter((item) => item.published),
    drafts: normalized.filter((item) => !item.published),
  };
}

export function getPublishedCustomerHandovers(items) {
  return splitCustomerHandovers(items).published;
}

/** Publishing appends to storage order; show the newest published post first. */
export function getLatestCustomerHandovers(items) {
  return getPublishedCustomerHandovers(items).reverse();
}

export function applyPhotoResultToMatchingDraft(current, originatingId, photo) {
  if (!current || current.id !== originatingId) return current;
  return { ...current, imageUrl: '', ...photo };
}

/** Derive a stable upload path for retries without replacing a different published image. */
export async function customerHandoverImagePath(file, handoverId) {
  const id = String(handoverId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!id) throw new Error('The handover is missing its ID. Reopen the draft and retry.');
  const extension = file.type === 'image/webp' ? 'webp' : 'jpg';
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  const version = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `customer-handovers/${id}-${version}.${extension}`;
}

/** Prepare the public record through an injected storage uploader for testability. */
export async function prepareCustomerHandoverForPublish(item, uploadPhoto) {
  let imageUrl = String(item.imageUrl || '').trim();
  if (!/^https?:\/\//i.test(imageUrl)) {
    const source = item.imageData || imageUrl;
    if (!source) throw new Error('The prepared photo is missing. Choose it again.');
    imageUrl = await uploadPhoto(dataUrlToFile(source), item.id);
  }
  if (!imageUrl) throw new Error('Photo upload did not return an image URL.');
  return { ...item, imageUrl, imageData: '', published: true };
}

export function replacePublishedCustomerHandover(items, item) {
  return [...getPublishedCustomerHandovers(items).filter((existing) => existing.id !== item.id), item];
}

/** Defer reading the collection until the provider's save queue runs. */
export function customerHandoverSettingsUpdate(id, record = null) {
  return (current) => ({
    ...current,
    customerHandovers: record
      ? replacePublishedCustomerHandover(current.customerHandovers, record)
      : getPublishedCustomerHandovers(current.customerHandovers).filter((item) => item.id !== id),
  });
}

export function readCustomerHandoverDrafts(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const raw = target?.getItem(DRAFTS_KEY);
    return splitCustomerHandovers(raw ? JSON.parse(raw) : []).drafts;
  } catch {
    return [];
  }
}

export function writeCustomerHandoverDrafts(drafts, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target) return false;
    target?.setItem(DRAFTS_KEY, JSON.stringify(splitCustomerHandovers(drafts).drafts));
    return true;
  } catch {
    return false;
  }
}
