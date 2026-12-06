import {
  capacityWh,
  capacityWhFromCapacity,
  formatCapacity,
  parseCapacityParts,
} from './battery.js';
import { DEFAULT_REAL_RANGE_FACTOR } from './rangeDefaults.js';

/** Align with simulator CHARGE_EFFICIENCY without importing the whole module. */
const CHARGE_EFFICIENCY = 0.9;

/** Chemistry presets used by the admin pack editor. */
export const CHEMISTRY_PRESETS = [
  {
    id: 'lead-acid',
    label: 'Lead Acid',
    batteryType: 'Lead Acid battery',
    warranty: '6 months',
    whPerKm: 18,
  },
  {
    id: 'lithium-ion',
    label: 'Lithium-ion',
    batteryType: 'Lithium-ion battery',
    warranty: '1 year',
    whPerKm: 15,
  },
  {
    id: 'lithium-pro',
    label: 'Lithium Pro',
    batteryType: 'Lithium Pro battery',
    warranty: '1 year',
    whPerKm: 14,
  },
  {
    id: 'lfp',
    label: 'LFP',
    batteryType: 'Lithium-ion (LFP)',
    warranty: '2 years',
    whPerKm: 14,
  },
  {
    id: 'graphene',
    label: 'Graphene',
    batteryType: 'Graphene battery',
    warranty: '1 year',
    whPerKm: 13,
  },
  {
    id: 'custom',
    label: 'Custom',
    batteryType: 'Custom battery',
    warranty: '6 months',
    whPerKm: 15,
  },
];

/** Quick-add chips that seed a new pack in the editor. */
export const QUICK_ADD_PRESETS = [
  {
    id: 'standard-48-24',
    name: 'Standard',
    chemistryId: 'lead-acid',
    voltage: 48,
    ah: 24,
    batteryType: 'Standard battery',
    batteryWarranty: '6 months',
  },
  {
    id: 'lithium-pro-48-40',
    name: 'Lithium Pro',
    chemistryId: 'lithium-pro',
    voltage: 48,
    ah: 40,
    batteryType: 'Lithium Pro battery',
    batteryWarranty: '1 year',
  },
  {
    id: 'lfp-48-30',
    name: 'LFP 30Ah',
    chemistryId: 'lfp',
    voltage: 48,
    ah: 30,
    batteryType: 'Lithium-ion (LFP)',
    batteryWarranty: '2 years',
  },
  {
    id: 'graphene-48-32',
    name: 'Graphene',
    chemistryId: 'graphene',
    voltage: 48,
    ah: 32,
    batteryType: 'Graphene battery',
    batteryWarranty: '1 year',
  },
];

export function getChemistry(chemistryId) {
  return CHEMISTRY_PRESETS.find((c) => c.id === chemistryId) || null;
}

export function inferChemistryId(batteryType) {
  const text = String(batteryType || '').toLowerCase();
  if (!text) return '';
  if (/lead\s*acid|standard/.test(text)) return 'lead-acid';
  if (/lithium\s*pro/.test(text)) return 'lithium-pro';
  if (/\blfp\b|lifepo4/.test(text)) return 'lfp';
  if (/graphene/.test(text)) return 'graphene';
  if (/lithium|li-?ion/.test(text)) return 'lithium-ion';
  if (/custom/.test(text)) return 'custom';
  return '';
}

export { formatCapacity, parseCapacityParts, capacityWh, capacityWhFromCapacity };

/** Build a capacity string from V + Ah when both are present. */
export function buildCapacityString(voltage, ah, fallback = '') {
  const formatted = formatCapacity(voltage, ah);
  return formatted || fallback || '';
}

/**
 * Keep batteryCapacity in sync with voltage/ah when present.
 * Accepts either flat V/Ah fields or an existing capacity string.
 */
export function normalizeVariantFields(variant = {}) {
  const fromCapacity = parseCapacityParts(variant.batteryCapacity);
  const voltageRaw = variant.voltage;
  const ahRaw = variant.ah;
  const voltage = Number(voltageRaw);
  const ah = Number(ahRaw);
  const resolvedVoltage = Number.isFinite(voltage) && voltage > 0
    ? voltage
    : (fromCapacity?.voltage || null);
  const resolvedAh = Number.isFinite(ah) && ah > 0
    ? ah
    : (fromCapacity?.ah || null);
  const batteryCapacity = buildCapacityString(
    resolvedVoltage,
    resolvedAh,
    variant.batteryCapacity || '',
  );
  const chemistryId = variant.chemistryId || inferChemistryId(variant.batteryType);

  return {
    ...variant,
    voltage: resolvedVoltage || '',
    ah: resolvedAh || '',
    batteryCapacity,
    chemistryId,
  };
}

/**
 * Estimate claimed range (km).
 * Prefer scaling from a filled reference pack by Wh ratio; else chemistry Wh/km hint.
 */
export function estimateRangeKm({ voltage, ah, chemistryId, referencePack } = {}) {
  const wh = capacityWh(voltage, ah);
  if (wh == null || wh <= 0) return null;

  if (referencePack) {
    const ref = normalizeVariantFields(referencePack);
    const refWh = capacityWh(ref.voltage, ref.ah) ?? capacityWhFromCapacity(ref.batteryCapacity);
    const refRange = Number(referencePack.range);
    if (refWh > 0 && Number.isFinite(refRange) && refRange > 0) {
      return Math.max(1, Math.round(refRange * (wh / refWh)));
    }
  }

  const chem = getChemistry(chemistryId) || getChemistry('lithium-ion');
  const whPerKm = chem?.whPerKm || 15;
  return Math.max(1, Math.round(wh / whPerKm));
}

/** Rough full-charge time from pack Ah (assumes ~5–6 A charger). */
export function estimateChargingTime(ah) {
  const a = Number(ah);
  if (!Number.isFinite(a) || a <= 0) return '';
  const low = Math.max(2, Math.round(a / 6));
  const high = Math.max(low + 1, Math.round(a / 5));
  return `${low}–${high} hrs`;
}

/**
 * Live preview numbers for a pack card.
 * @returns {{ wh: number|null, kwh: number|null, realRange: number|null, costPerCharge: number|null, label: string }}
 */
export function summarizePack(variant, { electricityRate = 7, realRangeFactor = DEFAULT_REAL_RANGE_FACTOR } = {}) {
  const normalized = normalizeVariantFields(variant || {});
  const wh = capacityWh(normalized.voltage, normalized.ah)
    ?? capacityWhFromCapacity(normalized.batteryCapacity);
  const kwh = wh != null ? Number((wh / 1000).toFixed(2)) : null;
  const claimed = Number(variant?.range);
  const factor = Number(realRangeFactor) || DEFAULT_REAL_RANGE_FACTOR;
  const realRange = Number.isFinite(claimed) && claimed > 0
    ? Math.round(claimed * factor)
    : null;

  let costPerCharge = null;
  if (kwh != null && kwh > 0) {
    const rate = Number(electricityRate);
    const safeRate = Number.isFinite(rate) && rate > 0 ? rate : 7;
    costPerCharge = Math.round((kwh / CHARGE_EFFICIENCY) * safeRate);
  }

  const parts = [];
  if (kwh != null) parts.push(`${kwh} kWh`);
  if (realRange != null) parts.push(`~${realRange} km real`);
  if (costPerCharge != null) parts.push(`~₹${costPerCharge}/charge`);

  return {
    wh,
    kwh,
    realRange,
    costPerCharge,
    label: parts.join(' · ') || 'Enter V + Ah for preview',
  };
}

/** Validate one pack for form submit. */
export function validatePack(variant) {
  const name = String(variant?.name || '').trim();
  const price = Number(variant?.price);
  const normalized = normalizeVariantFields(variant || {});
  const hasCapacity = Boolean(normalized.batteryCapacity);

  const errors = [];
  if (!name) errors.push('name');
  if (!Number.isFinite(price) || price <= 0) errors.push('price');
  if (!hasCapacity) errors.push('capacity');
  return { ok: errors.length === 0, errors, normalized };
}

/** Pick the cheapest pack with a positive price (for listing sync / reference). */
export function cheapestPack(packs = []) {
  const priced = (packs || []).filter((p) => Number.isFinite(Number(p.price)) && Number(p.price) > 0);
  if (!priced.length) return packs?.[0] || null;
  return priced.reduce((a, b) => (Number(a.price) <= Number(b.price) ? a : b));
}

/** First pack that has a usable range + capacity — preferred range reference. */
export function referencePackForEstimate(packs = [], excludeIndex = -1) {
  const list = packs || [];
  const candidates = list
    .map((pack, index) => ({ pack: normalizeVariantFields(pack), index }))
    .filter(({ pack, index }) => {
      if (index === excludeIndex) return false;
      const wh = capacityWh(pack.voltage, pack.ah) ?? capacityWhFromCapacity(pack.batteryCapacity);
      const range = Number(pack.range);
      return wh > 0 && Number.isFinite(range) && range > 0;
    });

  if (!candidates.length) return null;

  const cheapest = cheapestPack(candidates.map((c) => c.pack));
  return cheapest || candidates[0].pack;
}

export function createEmptyPack(seed = {}) {
  const chemistry = getChemistry(seed.chemistryId) || null;
  const voltage = seed.voltage ?? 48;
  const ah = seed.ah ?? '';
  const batteryType = seed.batteryType ?? chemistry?.batteryType ?? '';
  const batteryWarranty = seed.batteryWarranty ?? chemistry?.warranty ?? '';

  return normalizeVariantFields({
    id: seed.id || '',
    name: seed.name || '',
    price: seed.price ?? 0,
    chemistryId: seed.chemistryId || chemistry?.id || '',
    voltage,
    ah,
    batteryType,
    batteryWarranty,
    batteryCapacity: seed.batteryCapacity || '',
    range: seed.range ?? 0,
    rangeEstimated: seed.rangeEstimated ?? false,
  });
}

export function createPackFromQuickPreset(preset, { price = 0, range = 0 } = {}) {
  return createEmptyPack({
    ...preset,
    id: '',
    price,
    range,
    rangeEstimated: !range,
  });
}
