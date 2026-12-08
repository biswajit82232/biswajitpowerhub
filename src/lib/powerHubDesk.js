import { normalizeCatalogWorkspace, validateCatalogDraft } from './catalogWorkspace.js';
import { catalogModelPhotoUrls, MAX_CATALOG_MODEL_PHOTOS } from './catalogModelPhotos.js';

export const DESK_STOCK = Object.freeze({ in_stock: 'In stock', low_stock: 'Low stock', out_of_stock: 'Out of stock' });
export const DESK_CHANNELS = Object.freeze(['website', 'google-business', 'social']);
export const DESK_FILE_LIMIT = 2 * 1024 * 1024;
export const DESK_CATALOG_OPS = Object.freeze(['catalog.stock', 'catalog.add', 'catalog.edit', 'photo.add', 'photo.detach', 'catalog.undo']);

export class DeskError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (message) => { throw new DeskError(400, message); };
const slug = (v) => {
  if (typeof v !== 'string' || v.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)) fail('Use a valid catalogue ID.');
  return v;
};
export const whole = (n, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) fail('Use a whole number in the allowed range.');
  return n;
};
export const bounded = (x, max) => {
  if (typeof x !== 'string' || !x.trim() || x.trim().length > max || [...x].some((c) => {
    const code = c.charCodeAt(0);
    return code < 32 && ![9, 10, 13].includes(code);
  })) fail('Enter valid text within the displayed limit.');
  return x.trim();
};
export const requireUuid = (x) => {
  if (typeof x !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x)) fail('Invalid post ID.');
  return x;
};
export const specifiedStock = (v) => {
  if (typeof v !== 'string' || !Object.hasOwn(DESK_STOCK, v)) fail('Choose a stock status.');
  return v;
};

export function prepareCatalogueChange(raw, options, photoUrl) {
  const { operation, kind, id } = options;
  if (operation === 'catalog.undo') return { payload: null, target: 'catalog' };
  const photoOp = operation === 'photo.add' || operation === 'photo.detach';
  const k = photoOp ? 'model' : kind;
  const prop = k === 'model' ? 'models' : k === 'battery' ? 'batteries' : fail('Choose model or battery.');
  const key = slug(id);
  const workspace = normalizeCatalogWorkspace(raw);
  const index = workspace[prop].findIndex((x) => x.id === key);
  const item = workspace[prop][index];
  let next;
  if (operation === 'catalog.add') {
    if (item) throw new DeskError(409, 'This catalogue ID already exists.');
    const name = bounded(options.name, 100);
    const price = whole(options.price, 1, 10_000_000);
    next = k === 'model'
      ? { id: key, name, basePrice: price, stockStatus: 'out_of_stock', compatibleBatteryIds: [], specs: {} }
      : { id: key, name, price, stockStatus: 'out_of_stock', specs: {} };
  } else {
    if (!item) throw new DeskError(404, 'This catalogue item no longer exists.');
    if (operation === 'catalog.stock') next = { ...item, stockStatus: specifiedStock(options.stockStatus) };
    if (operation === 'catalog.edit') next = { ...item, name: bounded(options.name, 100) };
    if (photoOp) {
      const photos = catalogModelPhotoUrls(item);
      // Never flatten other existing images as a side-effect of a quick photo action.
      if (item.imageUrls === undefined && item.imageUrl) {
        throw new DeskError(409, 'Use Inventory to migrate this model’s older photo explicitly.');
      }
      if (operation === 'photo.add') {
        if (photos.length >= MAX_CATALOG_MODEL_PHOTOS) fail('This model already has six photos.');
        if (!photoUrl) return { target: `model:${key}`, uploadModel: key };
        next = { ...item, imageUrls: [...photos, photoUrl], imageUrl: photos[0] || photoUrl };
      } else {
        const at = whole(options.position, 1, MAX_CATALOG_MODEL_PHOTOS) - 1;
        if (!photos[at]) fail('There is no photo at this position.');
        const keep = photos.filter((_, i) => i !== at);
        next = { ...item, imageUrls: keep, imageUrl: keep[0] || '' };
      }
    }
  }
  if (!next) fail('Unknown catalogue action.');
  if (index < 0) workspace[prop].push(next);
  else workspace[prop][index] = next;
  const validated = validateCatalogDraft(workspace);
  if (!validated.ok) fail(validated.message);
  return { target: `${k}:${key}`, payload: validated.catalog };
}

export function enquiryDates(days, now = new Date()) {
  whole(days, 1, 90);
  return { since: new Date(now.getTime() - days * 86400000).toISOString(), until: now.toISOString() };
}
