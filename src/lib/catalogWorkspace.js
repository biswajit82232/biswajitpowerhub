import { catalogModelPhotoUrls, hasValidCatalogModelPhotos } from './catalogModelPhotos.js';

export const EMPTY_CATALOG_WORKSPACE = Object.freeze({ models: [], batteries: [] });
const STOCK_VALUES = new Set(['in_stock', 'low_stock', 'out_of_stock']);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isMissingCatalogPublicationTableError(error) {
  return error?.code === '42P01' || error?.code === 'PGRST205';
}

export function normalizeCatalogWorkspace(value) {
  if (!value || typeof value !== 'object') return { models: [], batteries: [] };
  return {
    models: Array.isArray(value.models) ? value.models.map((model) => ({
      id: String(model?.id || ''),
      name: String(model?.name || ''),
      basePrice: model?.basePrice === '' || model?.basePrice == null ? '' : Number(model.basePrice),
      stockStatus: STOCK_VALUES.has(model?.stockStatus) ? model.stockStatus : 'in_stock',
      compatibleBatteryIds: Array.isArray(model?.compatibleBatteryIds)
        ? [...new Set(model.compatibleBatteryIds.map(String))]
        : [],
      imageUrl: String(model?.imageUrl || ''),
      ...(model?.imageUrls !== undefined ? { imageUrls: Array.isArray(model.imageUrls) ? [...model.imageUrls] : model.imageUrls } : {}),
      specs: model?.specs && typeof model.specs === 'object' && !Array.isArray(model.specs)
        ? { ...model.specs }
        : {},
    })) : [],
    batteries: Array.isArray(value.batteries) ? value.batteries.map((battery) => ({
      id: String(battery?.id || ''),
      name: String(battery?.name || ''),
      price: battery?.price === '' || battery?.price == null ? '' : Number(battery.price),
      stockStatus: STOCK_VALUES.has(battery?.stockStatus) ? battery.stockStatus : 'in_stock',
      specs: battery?.specs && typeof battery.specs === 'object' && !Array.isArray(battery.specs)
        ? { ...battery.specs }
        : {},
    })) : [],
  };
}

export function slugifyCatalogName(value) {
  return String(value || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function validRupees(value) {
  return Number.isSafeInteger(Number(value)) && Number(value) > 0 && Number(value) <= 10000000;
}

function validOptionalWhole(value) {
  return value === '' || value == null || (Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100000);
}

export function isSafeCatalogImageUrl(value) {
  const imageUrl = String(value || '').trim();
  if (!imageUrl) return true;
  if (imageUrl.length > 2048 || imageUrl.includes('\\')) return false;
  if (imageUrl.startsWith('/')) return !imageUrl.startsWith('//');
  try {
    const parsed = new URL(imageUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function uniqueIds(items, label) {
  const ids = items.map((item) => item.id);
  if (ids.some((id) => !SLUG_PATTERN.test(id))) return `${label} need a name that produces a valid URL slug.`;
  if (new Set(ids).size !== ids.length) return `${label} must have unique names / URL slugs.`;
  return '';
}

export function validateCatalogDraft(workspace, { forPublish = false } = {}) {
  const catalog = normalizeCatalogWorkspace(workspace);
  if (catalog.models.length > 250 || catalog.batteries.length > 100) {
    return { ok: false, message: 'This catalog is larger than the supported limit.' };
  }
  const modelIds = uniqueIds(catalog.models, 'Models');
  if (modelIds) return { ok: false, message: modelIds };
  const batteryIds = uniqueIds(catalog.batteries, 'Batteries');
  if (batteryIds) return { ok: false, message: batteryIds };

  for (const model of catalog.models) {
    if (!model.name.trim()) return { ok: false, message: 'Every model needs a name.' };
    if (!validRupees(model.basePrice)) return { ok: false, message: `${model.name}: enter a whole-number scooter-only price above ₹0.` };
    if (!STOCK_VALUES.has(model.stockStatus)) return { ok: false, message: `${model.name}: choose a valid stock status.` };
    if (!Array.isArray(model.compatibleBatteryIds)) return { ok: false, message: `${model.name}: battery selections are invalid.` };
    if (!hasValidCatalogModelPhotos(model)) return { ok: false, message: `${model.name}: use up to six photos uploaded for this model.` };
    if (!isSafeCatalogImageUrl(model.imageUrl)) return { ok: false, message: `${model.name}: use a valid HTTPS, HTTP, or same-site photo URL.` };
    if (!validOptionalWhole(model.specs.topSpeed) || !validOptionalWhole(model.specs.rangeKm)) return { ok: false, message: `${model.name}: optional speed and range must be whole numbers above or equal to zero.` };
  }
  for (const battery of catalog.batteries) {
    if (!battery.name.trim()) return { ok: false, message: 'Every battery needs a name.' };
    if (!validRupees(battery.price)) return { ok: false, message: `${battery.name}: enter a whole-number battery-only price above ₹0.` };
    if (!STOCK_VALUES.has(battery.stockStatus)) return { ok: false, message: `${battery.name}: choose a valid stock status.` };
    if (!validOptionalWhole(battery.specs.voltage) || !validOptionalWhole(battery.specs.ah) || !validOptionalWhole(battery.specs.rangeKm)) return { ok: false, message: `${battery.name}: optional voltage, Ah, and range must be whole numbers above or equal to zero.` };
  }
  const batteryIdsSet = new Set(catalog.batteries.map((battery) => battery.id));
  for (const model of catalog.models) {
    if (model.compatibleBatteryIds.some((id) => !batteryIdsSet.has(id))) {
      return { ok: false, message: `${model.name}: remove any battery selection that no longer exists.` };
    }
  }
  if (forPublish && (!catalog.models.length || !catalog.batteries.length)) {
    return { ok: false, message: 'Add at least one complete model and one complete battery before publishing.' };
  }
  return { ok: true, catalog };
}

export const STOCK_SORT_ORDER = { in_stock: 0, low_stock: 1, out_of_stock: 2 };

/** Low-stock still means sellable; only out-of-stock batteries are unavailable. */
export function isBatteryAvailable(battery) {
  return Boolean(battery && battery.stockStatus !== 'out_of_stock');
}

export function calculateBundlePrice(model, battery) {
  const base = Number(model?.basePrice);
  const pack = Number(battery?.price);
  if (!validRupees(base) || !validRupees(pack)) return null;
  return base + pack;
}

/** Convert only an explicit published snapshot to the existing public scooter shape. */
export function publishedCatalogToScooters(payload) {
  // The DB stores extra JSON fields as-is. Corrupt optional photo data must
  // not turn an otherwise valid published catalog into legacy inventory.
  const modelsWithSafePhotos = Array.isArray(payload?.models)
    ? payload.models.map((model) => model?.imageUrls === undefined
      ? model : { ...model, imageUrls: catalogModelPhotoUrls(model) })
    : payload?.models;
  const checked = validateCatalogDraft({ ...payload, models: modelsWithSafePhotos }, { forPublish: true });
  if (!checked.ok) return [];
  const { models, batteries } = checked.catalog;
  const batteryById = new Map(batteries.map((battery) => [battery.id, battery]));
  return [...models]
    .map((model) => {
      const variants = model.compatibleBatteryIds
        .map((id) => batteryById.get(id))
        .filter(isBatteryAvailable)
        .map((battery) => {
          const totalPrice = calculateBundlePrice(model, battery);
          return {
            id: battery.id,
            name: battery.name,
            price: totalPrice,
            modelPrice: Number(model.basePrice),
            batteryPrice: Number(battery.price),
            stockStatus: battery.stockStatus,
            batteryType: battery.specs.chemistry || battery.name,
            batteryCapacity: battery.specs.capacity || '',
            batteryWarranty: battery.specs.warranty || '',
            range: Number(battery.specs.rangeKm) || 0,
            voltage: Number(battery.specs.voltage) || undefined,
            ah: Number(battery.specs.ah) || undefined,
            catalogId: battery.id,
          };
        })
        .filter((variant) => Number.isSafeInteger(variant.price) && variant.price > 0)
        .sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
      const images = catalogModelPhotoUrls(model);
      const startingPrice = variants.length ? Math.min(...variants.map((variant) => variant.price)) : null;
      return {
        id: model.id,
        name: model.name,
        brand: 'PowerHub',
        tagline: model.specs.tagline || '',
        images,
        image: images[0] || '',
        hue: model.specs.hue || 'blue',
        price: startingPrice,
        basePrice: Number(model.basePrice),
        variants,
        stock: model.stockStatus,
        topSpeed: Number(model.specs.topSpeed) || 0,
        range: Number(variants[0]?.range) || 0,
        batteryCapacity: variants[0]?.batteryCapacity || '',
        batteryType: variants[0]?.batteryType || '',
        colors: Array.isArray(model.specs.colors) ? model.specs.colors : [],
        noLicence: model.specs.noLicence !== false,
        noRegistration: model.specs.noRegistration !== false,
        featured: model.specs.featured === true,
        isBudget: model.specs.isBudget === true,
        isPremium: model.specs.isPremium === true,
        description: model.specs.description || '',
        pricingOrigin: 'published-catalog',
        pricingVerified: startingPrice != null,
        verifiedVariantPrices: variants.length > 0 && variants.every((variant) => Number.isSafeInteger(variant.price) && variant.price > 0),
        publishedCatalog: true,
        componentPricingMode: true,
        askPrice: variants.length === 0,
      };
    })
    .sort((a, b) => (STOCK_SORT_ORDER[a.stock] ?? 2) - (STOCK_SORT_ORDER[b.stock] ?? 2)
      || (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER)
      || a.name.localeCompare(b.name));
}
