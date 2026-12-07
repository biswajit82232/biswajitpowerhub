/** Versioned, opt-in component pricing kept in the existing site_settings.content JSON. */
export const COMPONENT_PRICING_VERSION = 1;

export function normalizeComponentPricing(raw) {
  const value = raw?.version === COMPONENT_PRICING_VERSION ? raw : {};
  const packPrices = {};
  for (const [id, price] of Object.entries(value.packPrices || {})) {
    const amount = price === '' || price == null ? null : Number(price);
    packPrices[String(id)] = Number.isFinite(amount) && amount > 0 ? Math.round(amount) : null;
  }
  const models = {};
  for (const [id, model] of Object.entries(value.models || {})) {
    if (!id || model?.mode !== 'components') continue;
    const basePrice = model.basePrice === '' || model.basePrice == null ? null : Number(model.basePrice);
    models[String(id)] = {
      mode: 'components',
      basePrice: Number.isFinite(basePrice) && basePrice > 0 ? Math.round(basePrice) : null,
    };
  }
  return { version: COMPONENT_PRICING_VERSION, packPrices, models };
}

export function getComponentModel(pricing, modelId) {
  const normalized = normalizeComponentPricing(pricing);
  const model = normalized.models?.[String(modelId)];
  return model?.mode === 'components' ? model : null;
}

export function isComponentPricingEnabled(pricing, modelId) {
  return getComponentModel(pricing, modelId)?.mode === 'components';
}

export function assembleComponentPrice(basePrice, batteryOnlyPrice) {
  const base = Number(basePrice);
  const battery = Number(batteryOnlyPrice);
  if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(battery) || battery <= 0) return null;
  return Math.round(base + battery);
}

export function getCheapestVariant(variants = []) {
  return (variants || []).reduce((cheapest, candidate) => (
    !cheapest || Number(candidate?.price) < Number(cheapest.price) ? candidate : cheapest
  ), null);
}

/** Validate the active quote independently from the stored legacy rollback value. */
export function resolveInventorySubmissionPrice({
  componentEnabled, componentTotals, preserveLegacyPrice, legacyPrice, enteredPrice, legacyVariants = [],
}) {
  const positivePrice = (value) => Number.isFinite(Number(value)) && Number(value) > 0;
  if (componentEnabled) {
    const variants = componentTotals?.variants || [];
    if (!componentTotals?.complete || !variants.length || !variants.every((variant) => positivePrice(variant.price))) {
      return null;
    }
    if (!preserveLegacyPrice) return Number(getCheapestVariant(variants).price);
  }
  if (preserveLegacyPrice) {
    const stored = Number(legacyPrice);
    return legacyPrice != null && Number.isFinite(stored) && stored >= 0 ? stored : null;
  }
  const selected = legacyVariants.length ? getCheapestVariant(legacyVariants)?.price : enteredPrice;
  return positivePrice(selected) ? Number(selected) : null;
}

export function validateComponentPackPrices(pricing) {
  for (const [id, value] of Object.entries(pricing?.packPrices || {})) {
    if (value == null || value === '') continue;
    const price = Number(value);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(price)) {
      return { ok: false, message: `Battery-only price for pack ${id} must be a whole rupee amount above 0.` };
    }
  }
  return { ok: true };
}

/** Calculate a complete all-pack public quote; incomplete pack data blocks all model totals. */
export function getComponentTotals({ modelId, packs = [], scooterConfig = {}, pricing }) {
  const normalized = normalizeComponentPricing(pricing);
  const model = normalized.models[String(modelId)];
  if (model?.mode !== 'components') return null;
  if (!Number.isFinite(Number(model.basePrice)) || Number(model.basePrice) <= 0) {
    return { enabled: true, complete: false, variants: [] };
  }
  const config = scooterConfig?.[String(modelId)];
  const enabledPacks = (packs || []).filter((pack) => {
    if (!pack || pack.enabled === false) return false;
    if (config?.mode === 'custom') return (config.packIds || []).map(String).includes(String(pack.id));
    return pack.appliesToAll !== false || (pack.scooterIds || []).map(String).includes(String(modelId));
  });
  const variants = enabledPacks.map((pack) => ({
    id: String(pack.id),
    name: pack.name,
    price: assembleComponentPrice(model.basePrice, normalized.packPrices[String(pack.id)]),
    batteryType: pack.batteryType,
    batteryCapacity: pack.batteryCapacity,
    batteryWarranty: pack.batteryWarranty,
    range: Number(config?.overrides?.[String(pack.id)]?.range) || Number(pack.defaultRange || pack.range) || 0,
    chemistryId: pack.chemistryId,
    voltage: pack.voltage,
    ah: pack.ah,
    catalogId: String(pack.id),
  }));
  const complete = variants.length > 0 && variants.every((variant) => variant.price != null);
  return { enabled: true, complete, variants: complete ? variants : variants.map((variant) => ({ ...variant, price: 0 })) };
}

function fromPrice(prices) {
  if (!prices.length) return null;
  return Math.min(...prices);
}

/** Before/after starting totals for every opted-in model affected by a shared pack edit. */
export function buildBatteryPriceImpact({ scooters = [], packs = [], scooterConfig = {}, pricing, nextPackPrices = {} }) {
  const current = normalizeComponentPricing(pricing);
  const next = normalizeComponentPricing({ ...current, packPrices: { ...current.packPrices, ...nextPackPrices } });
  const changedIds = new Set(Object.keys(nextPackPrices).filter((id) => current.packPrices[id] !== next.packPrices[id]));
  if (!changedIds.size) return [];
  return (scooters || []).flatMap((scooter) => {
    const model = current.models[String(scooter.id)];
    if (model?.mode !== 'components') return [];
    const before = getComponentTotals({ modelId: scooter.id, packs, scooterConfig, pricing: current });
    const after = getComponentTotals({ modelId: scooter.id, packs, scooterConfig, pricing: next });
    if (!before || !after || !before.variants.some((variant) => changedIds.has(variant.id))) return [];
    const beforePrices = before.variants.map((variant) => Number(variant.price)).filter((price) => price > 0);
    const afterPrices = after.variants.map((variant) => Number(variant.price)).filter((price) => price > 0);
    return [{
      id: scooter.id,
      name: scooter.name,
      before: before.complete ? fromPrice(beforePrices) : null,
      after: after.complete ? fromPrice(afterPrices) : null,
    }];
  });
}
