/**
 * Universal battery pack catalog — define once, apply to scooters.
 * Runtime resolution prefers this catalog over per-scooter freeform variants.
 */

import {
  CHEMISTRY_PRESETS,
  QUICK_ADD_PRESETS,
  createEmptyPack,
  normalizeVariantFields,
  validatePack,
} from './batteryPack.js';
import { slugify } from './utils.js';
import { getComponentTotals, isComponentPricingEnabled } from './componentPricing.js';

/** Module registry so getScooterVariants() can resolve without prop drilling. */
let catalogRef = [];
let scooterConfigRef = {};
let componentPricingRef = { version: 1, models: {}, packPrices: {} };
let batteryStateHydrated = true;
let registryRevision = 0;
const registryListeners = new Set();

export function setUniversalBatteryState({ packs = [], scooterConfig = {}, componentPricing = {}, hydrated = true } = {}) {
  catalogRef = Array.isArray(packs) ? packs : [];
  scooterConfigRef = scooterConfig && typeof scooterConfig === 'object' ? scooterConfig : {};
  componentPricingRef = componentPricing && typeof componentPricing === 'object' ? componentPricing : {};
  batteryStateHydrated = Boolean(hydrated);
  registryRevision += 1;
  registryListeners.forEach((listener) => listener());
}

export function isUniversalBatteryStateHydrated() {
  return batteryStateHydrated;
}

export function getUniversalBatteryRevision() {
  return registryRevision;
}

export function subscribeUniversalBatteryState(listener) {
  registryListeners.add(listener);
  return () => registryListeners.delete(listener);
}

export function getUniversalBatteryPacks() {
  return catalogRef;
}

export function getScooterBatteryConfig() {
  return scooterConfigRef;
}

export function getComponentPricingState() {
  return componentPricingRef;
}

export function isComponentPricingForScooter(scooterId) {
  return isComponentPricingEnabled(componentPricingRef, scooterId);
}

export function createUniversalPack(seed = {}) {
  const base = createEmptyPack(seed);
  const id = String(seed.id || slugify(seed.name || base.name || 'pack') || `pack-${Date.now()}`).trim();
  return {
    ...base,
    id,
    defaultPrice: Number(seed.defaultPrice ?? seed.price ?? 0) || 0,
    defaultRange: Number(seed.defaultRange ?? seed.range ?? 0) || 0,
    enabled: seed.enabled !== false,
    appliesToAll: seed.appliesToAll !== false,
    scooterIds: Array.isArray(seed.scooterIds) ? seed.scooterIds.map(String) : [],
  };
}

export function defaultUniversalPacks() {
  return QUICK_ADD_PRESETS.map((preset) =>
    createUniversalPack({
      ...preset,
      id: preset.id,
      defaultPrice: 0,
      defaultRange: 0,
      enabled: true,
      appliesToAll: true,
      scooterIds: [],
    }),
  );
}

export function normalizeUniversalPacks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((pack) => {
      if (!pack || typeof pack !== 'object') return null;
      return createUniversalPack(pack);
    })
    .filter(Boolean);
}

export function normalizeScooterBatteryConfig(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const next = {};
  for (const [scooterId, value] of Object.entries(raw)) {
    if (!scooterId || !value || typeof value !== 'object') continue;
    next[String(scooterId)] = {
      mode: value.mode === 'custom' ? 'custom' : 'inherit',
      packIds: Array.isArray(value.packIds) ? value.packIds.map(String) : [],
      overrides:
        value.overrides && typeof value.overrides === 'object'
          ? Object.fromEntries(
              Object.entries(value.overrides).map(([packId, override]) => [
                String(packId),
                {
                  price: override?.price !== undefined && override?.price !== ''
                    ? Number(override.price)
                    : undefined,
                  range: override?.range !== undefined && override?.range !== ''
                    ? Number(override.range)
                    : undefined,
                },
              ]),
            )
          : {},
    };
  }
  return next;
}

/** Which catalog packs apply to a scooter id. */
export function packIdsForScooter(scooterId, packs = catalogRef, scooterConfig = scooterConfigRef) {
  const id = String(scooterId || '');
  const config = scooterConfig?.[id];
  const enabledPacks = (packs || []).filter((pack) => pack && pack.enabled !== false);

  if (config?.mode === 'custom') {
    const allow = new Set((config.packIds || []).map(String));
    return enabledPacks.filter((pack) => allow.has(String(pack.id))).map((pack) => String(pack.id));
  }

  return enabledPacks
    .filter((pack) => {
      if (pack.appliesToAll !== false) return true;
      return (pack.scooterIds || []).map(String).includes(id);
    })
    .map((pack) => String(pack.id));
}

/** Build buyable variant rows for a scooter from the universal catalog. */
export function resolveVariantsFromCatalog(
  scooter,
  packs = catalogRef,
  scooterConfig = scooterConfigRef,
) {
  if (scooter?.publishedCatalog === true) {
    return Array.isArray(scooter.variants) ? scooter.variants : [];
  }
  if (isComponentPricingEnabled(componentPricingRef, scooter?.id)) {
    const componentTotals = getComponentTotals({
      modelId: scooter.id,
      packs,
      scooterConfig,
      pricing: componentPricingRef,
    });
    return componentTotals?.variants || [];
  }
  if (!scooter || !Array.isArray(packs) || !packs.length) return null;

  const packById = new Map(packs.map((pack) => [String(pack.id), pack]));
  const ids = packIdsForScooter(scooter.id, packs, scooterConfig);
  const overrides = scooterConfig?.[String(scooter.id)]?.overrides || {};

  const resolved = ids
    .map((packId) => {
      const pack = packById.get(String(packId));
      if (!pack) return null;
      const override = overrides[String(packId)] || {};
      const price = Number(
        override.price !== undefined && Number.isFinite(Number(override.price))
          ? override.price
          : pack.defaultPrice ?? pack.price ?? 0,
      );
      const range = Number(
        override.range !== undefined && Number.isFinite(Number(override.range))
          ? override.range
          : pack.defaultRange ?? pack.range ?? 0,
      );
      const normalized = normalizeVariantFields({
        ...pack,
        id: pack.id,
        name: pack.name,
        price,
        range,
        batteryType: pack.batteryType,
        batteryWarranty: pack.batteryWarranty,
        batteryCapacity: pack.batteryCapacity,
      });
      return {
        id: String(pack.id),
        name: normalized.name,
        price: Number.isFinite(price) ? price : 0,
        range: Number.isFinite(range) ? range : 0,
        batteryType: normalized.batteryType,
        batteryWarranty: normalized.batteryWarranty,
        batteryCapacity: normalized.batteryCapacity,
        chemistryId: normalized.chemistryId,
        voltage: normalized.voltage,
        ah: normalized.ah,
        catalogId: String(pack.id),
      };
    })
    .filter(Boolean);

  return resolved;
}

export function validateUniversalPack(pack) {
  const candidate = {
    ...pack,
    price: Number(pack?.defaultPrice ?? pack?.price ?? 0),
    range: Number(pack?.defaultRange ?? pack?.range ?? 0),
  };
  return validatePack(candidate);
}

export function validateCatalogPacks(packs) {
  const invalid = (packs || []).findIndex((pack) => !validateUniversalPack(pack).ok);
  if (invalid < 0) return { ok: true };
  return {
    ok: false,
    message: `Pack ${invalid + 1} needs a name, default price above 0, and capacity (V + Ah).`,
  };
}

export { CHEMISTRY_PRESETS, QUICK_ADD_PRESETS };
