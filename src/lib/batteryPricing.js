/**
 * One battery list, many scooty models.
 *
 * A model's starting price and starting range belong to the cheapest pack
 * (lowest extra price). Every other pack is:
 *   price = starting price + (pack extra − cheapest extra)
 *   range = starting range + (pack extra km − cheapest extra km)
 * A model can pin a different price or range for one pack. That pin is kept
 * when the shared list changes.
 */

import { normalizeScooter } from './scooterVariants.js';
import { formatINR, slugify } from './utils.js';

export const SCOOTER_CACHE_KEY = 'scooters_v8';
export const BATTERY_CACHE_KEY = 'battery_catalog_v1';

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function trimNum(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return String(Math.round(n * 1000) / 1000);
}

export function batteryCapacityLabel(battery) {
  const voltage = num(battery?.voltage);
  const ah = num(battery?.ah);
  if (voltage > 0 && ah > 0) return `${trimNum(voltage)}V / ${trimNum(ah)}Ah`;
  return '';
}

export function batteryTypeLabel(battery) {
  const name = String(battery?.name || '').trim();
  if (!name) return 'Battery';
  if (/battery/i.test(name)) return name;
  return `${name} battery`;
}

export function formatExtraPrice(amount) {
  const n = Math.round(num(amount));
  if (n === 0) return 'Included in starting price';
  const abs = formatINR(Math.abs(n));
  return n > 0 ? `+${abs}` : `−${abs}`;
}

export function formatExtraKm(amount) {
  const n = Math.round(num(amount));
  if (n === 0) return 'Same as starting range';
  return n > 0 ? `+${n} km` : `${n} km`;
}

export function normalizeBattery(raw, index = 0) {
  const name = String(raw?.name || '').trim();
  const id = slugify(String(raw?.id || name || ''));
  return {
    id,
    name,
    voltage: num(raw?.voltage),
    ah: num(raw?.ah),
    warranty: String(raw?.warranty || '').trim(),
    extraPrice: Math.round(num(raw?.extraPrice)),
    extraKm: Math.round(num(raw?.extraKm)),
    sort: Number.isFinite(Number(raw?.sort)) ? Number(raw.sort) : index,
  };
}

export function normalizeBatteryList(list) {
  const used = new Set();
  const out = [];
  (Array.isArray(list) ? list : []).forEach((raw, index) => {
    const battery = normalizeBattery(raw, index);
    if (!battery.id || !battery.name || !(battery.voltage > 0) || !(battery.ah > 0)) return;
    let id = battery.id;
    let n = 2;
    while (used.has(id)) {
      id = `${battery.id}-${n}`;
      n += 1;
    }
    used.add(id);
    out.push({ ...battery, id });
  });
  return out.sort((a, b) => a.sort - b.sort || a.ah - b.ah || a.name.localeCompare(b.name));
}

export function parseVoltageAh(capacity) {
  const text = String(capacity || '');
  const voltAh = text.match(/(\d+(?:\.\d+)?)\s*V\s*[/\s·]+\s*(\d+(?:\.\d+)?)\s*Ah/i);
  if (!voltAh) return null;
  return { voltage: Number(voltAh[1]), ah: Number(voltAh[2]) };
}

export function matchBattery(variant, catalog) {
  if (!variant || !catalog?.length) return null;
  const byId = catalog.find((b) => b.id === variant.id);
  if (byId) return byId;
  const parts = parseVoltageAh(variant.batteryCapacity);
  if (!parts) return null;
  return catalog.find((b) => num(b.voltage) === parts.voltage && num(b.ah) === parts.ah) || null;
}

export function deriveBatteryOptions(scooter) {
  if (Array.isArray(scooter?.batteryOptions) && scooter.batteryOptions.length) {
    return scooter.batteryOptions.map((opt) => ({
      id: opt.id,
      ...(opt.price != null && opt.price !== '' ? { price: num(opt.price) } : {}),
      ...(opt.range != null && opt.range !== '' ? { range: num(opt.range) } : {}),
    })).filter((opt) => opt.id);
  }
  const variants = Array.isArray(scooter?.variants) ? scooter.variants : [];
  if (!variants.length || !variants.every((v) => v?.catalogLinked)) return [];
  return variants.map((v) => ({
    id: v.id,
    ...(v.priceOverride != null && v.priceOverride !== '' ? { price: num(v.priceOverride) } : {}),
    ...(v.rangeOverride != null && v.rangeOverride !== '' ? { range: num(v.rangeOverride) } : {}),
  })).filter((opt) => opt.id);
}

function referencePack(selected) {
  return selected.reduce((best, item) => {
    const extra = num(item.battery.extraPrice) - num(best.battery.extraPrice);
    if (extra) return extra < 0 ? item : best;
    const sort = num(item.battery.sort) - num(best.battery.sort);
    if (sort) return sort < 0 ? item : best;
    return num(item.battery.ah) < num(best.battery.ah) ? item : best;
  });
}

/**
 * Build the packs shown on the website for one scooty.
 * Returns null when this model is not using the shared battery list.
 */
export function buildVariantsFromBatteries(scooter, catalog) {
  const options = deriveBatteryOptions(scooter);
  const list = normalizeBatteryList(catalog);
  if (!options.length || !list.length) return null;

  const byId = new Map(list.map((b) => [b.id, b]));
  const selected = options
    .map((opt) => {
      const battery = byId.get(opt.id);
      return battery ? { opt, battery } : null;
    })
    .filter(Boolean);
  if (!selected.length) return null;

  const reference = referencePack(selected);
  const refExtra = num(reference.battery.extraPrice);
  const refKm = num(reference.battery.extraKm);
  const startPrice = num(scooter?.price);
  const startRange = num(scooter?.range);

  const display = [...selected].sort((a, b) => (
    num(a.battery.sort) - num(b.battery.sort) || num(a.battery.ah) - num(b.battery.ah)
  ));

  return display.map(({ opt, battery }) => {
    const isReference = battery.id === reference.battery.id;
    const listPrice = Math.round(startPrice + (num(battery.extraPrice) - refExtra));
    const listRange = Math.max(0, Math.round(startRange + (num(battery.extraKm) - refKm)));
    let price = listPrice;
    let range = listRange;
    let customPrice = false;
    let customRange = false;
    if (!isReference && opt.price != null && opt.price !== '' && Number.isFinite(Number(opt.price))) {
      price = Math.round(Number(opt.price));
      customPrice = price !== listPrice;
    }
    if (!isReference && opt.range != null && opt.range !== '' && Number.isFinite(Number(opt.range))) {
      range = Math.max(0, Math.round(Number(opt.range)));
      customRange = range !== listRange;
    }
    return {
      id: battery.id,
      name: battery.name,
      price,
      listPrice,
      range,
      listRange,
      isReference,
      customPrice,
      customRange,
      batteryType: batteryTypeLabel(battery),
      batteryCapacity: batteryCapacityLabel(battery),
      batteryWarranty: battery.warranty || '',
    };
  });
}

export function stampCatalogVariants(variants, options) {
  const byId = new Map((options || []).map((opt) => [opt.id, opt]));
  return (variants || []).map((variant) => {
    const opt = byId.get(variant.id) || {};
    const stamped = {
      id: variant.id,
      name: variant.name,
      price: variant.price,
      batteryType: variant.batteryType,
      batteryCapacity: variant.batteryCapacity,
      batteryWarranty: variant.batteryWarranty || '',
      range: variant.range,
      catalogLinked: true,
    };
    if (!variant.isReference && opt.price != null && opt.price !== '' && variant.customPrice) {
      stamped.priceOverride = Math.round(Number(opt.price));
    }
    if (!variant.isReference && opt.range != null && opt.range !== '' && variant.customRange) {
      stamped.rangeOverride = Math.round(Number(opt.range));
    }
    return stamped;
  });
}

const CATALOG_ONLY_FIELDS = [
  'catalogLinked',
  'priceOverride',
  'rangeOverride',
  'listPrice',
  'listRange',
  'isReference',
  'customPrice',
  'customRange',
];

export function stripCatalogFields(variant) {
  if (!variant || typeof variant !== 'object') return variant;
  const rest = { ...variant };
  for (const key of CATALOG_ONLY_FIELDS) delete rest[key];
  return rest;
}

function cleanOptions(scooter, catalog) {
  const options = deriveBatteryOptions(scooter);
  const built = buildVariantsFromBatteries({ ...scooter, batteryOptions: options }, catalog) || [];
  return options
    .filter((opt) => built.some((variant) => variant.id === opt.id))
    .map((opt) => {
      const variant = built.find((item) => item.id === opt.id);
      const next = { id: opt.id };
      if (variant?.customPrice) next.price = variant.price;
      if (variant?.customRange) next.range = variant.range;
      return next;
    });
}

/** Persistable scooter: shared packs are written as normal variants, with the math flags kept. */
export function materializeScooter(scooter, catalog) {
  const options = deriveBatteryOptions(scooter);
  if (!options.length) {
    return {
      ...scooter,
      batteryOptions: [],
      variants: (scooter.variants || []).map(stripCatalogFields),
    };
  }
  const cleaned = cleanOptions({ ...scooter, batteryOptions: options }, catalog);
  const built = buildVariantsFromBatteries({ ...scooter, batteryOptions: cleaned }, catalog);
  if (!built?.length) {
    if (!normalizeBatteryList(catalog).length) {
      return {
        ...scooter,
        batteryOptions: [],
        variants: (scooter.variants || []).map(stripCatalogFields),
      };
    }
    throw new Error('Those batteries are not in the battery list. Add them under Batteries, then tick them on this scooty.');
  }
  const reference = built.find((variant) => variant.isReference) || built[0];
  return {
    ...scooter,
    price: Math.round(num(scooter.price)),
    range: Math.max(0, Math.round(num(scooter.range))),
    variants: stampCatalogVariants(built, cleaned),
    batteryOptions: cleaned,
    batteryType: reference.batteryType || scooter.batteryType,
    batteryCapacity: reference.batteryCapacity || scooter.batteryCapacity,
    batteryWarranty: reference.batteryWarranty || scooter.batteryWarranty,
  };
}

/** Public / admin read: recompute pack prices from the shared list when this model uses it. */
export function presentScooter(scooter, catalog = []) {
  if (!scooter) return scooter;
  const options = deriveBatteryOptions(scooter);
  if (!options.length || !catalog?.length) return normalizeScooter(scooter);
  const built = buildVariantsFromBatteries({ ...scooter, batteryOptions: options }, catalog);
  if (!built?.length) return normalizeScooter(scooter);
  const normalized = normalizeScooter({
    ...scooter,
    variants: stampCatalogVariants(built, options),
    batteryOptions: options,
  });
  return { ...normalized, batteryOptions: options };
}

function cheapestVariant(variants) {
  const priced = (variants || []).filter((variant) => num(variant?.price) > 0);
  if (!priced.length) return null;
  return priced.reduce((a, b) => (num(a.price) <= num(b.price) ? a : b));
}

/**
 * Point a scooty at the shared battery list.
 * Packs it already sells keep their current price and range when those differ
 * from the list. Packs that are not in the list are named in `dropped`.
 */
export function suggestAdoption(scooter, catalog) {
  const list = normalizeBatteryList(catalog);
  if (!scooter || !list.length) return { scooter, dropped: [] };

  const existing = deriveBatteryOptions(scooter);
  if (existing.length) {
    const byId = new Map(existing.map((opt) => [opt.id, opt]));
    return {
      scooter: {
        ...scooter,
        batteryOptions: list.map((battery) => byId.get(battery.id) || { id: battery.id }),
      },
      dropped: [],
    };
  }

  const variants = Array.isArray(scooter.variants) ? scooter.variants : [];
  const reference = [...list].sort((a, b) => (
    num(a.extraPrice) - num(b.extraPrice) || num(a.sort) - num(b.sort) || num(a.ah) - num(b.ah)
  ))[0];
  const cheapest = cheapestVariant(variants);
  const anchor = cheapest ? matchBattery(cheapest, list) : null;
  const anchorPrice = cheapest ? num(cheapest.price) : num(scooter.price);
  const anchorRange = cheapest && cheapest.range != null ? num(cheapest.range) : num(scooter.range);
  const anchorExtra = anchor ? num(anchor.extraPrice) : num(reference.extraPrice);
  const anchorKm = anchor ? num(anchor.extraKm) : num(reference.extraKm);
  let price = Math.round(anchorPrice - (anchorExtra - num(reference.extraPrice)));
  let range = Math.round(anchorRange - (anchorKm - num(reference.extraKm)));
  if (!(price > 0)) price = Math.round(anchorPrice);
  if (!(range >= 0)) range = Math.max(0, Math.round(anchorRange));

  const dropped = [];
  const matched = [];
  for (const variant of variants) {
    const battery = matchBattery(variant, list);
    if (!battery || matched.some((item) => item.battery.id === battery.id)) {
      const label = String(variant?.name || variant?.id || '').trim();
      if (label) dropped.push(label);
      continue;
    }
    matched.push({ variant, battery });
  }

  const draft = { ...scooter, price, range, batteryOptions: list.map((battery) => ({ id: battery.id })) };
  const built = buildVariantsFromBatteries(draft, list) || [];
  const options = list.map((battery) => {
    const hit = matched.find((item) => item.battery.id === battery.id);
    const computed = built.find((variant) => variant.id === battery.id);
    if (!hit || !computed || computed.isReference) return { id: battery.id };
    const next = { id: battery.id };
    if (Math.round(num(hit.variant.price)) !== computed.listPrice) next.price = Math.round(num(hit.variant.price));
    if (hit.variant.range != null && Math.round(num(hit.variant.range)) !== computed.listRange) {
      next.range = Math.round(num(hit.variant.range));
    }
    return next;
  });

  return {
    scooter: { ...scooter, price, range, batteryOptions: options },
    dropped,
  };
}

export function adoptionPreview(scooters, catalog) {
  return (scooters || []).map((scooter) => {
    const { scooter: next, dropped } = suggestAdoption(scooter, catalog);
    return {
      id: scooter.id,
      name: scooter.name,
      dropped,
      packs: buildVariantsFromBatteries(next, catalog) || [],
    };
  });
}

export function initialBatteryEditorState(scooter, catalog) {
  const options = deriveBatteryOptions(scooter);
  if (options.length) {
    return {
      mode: 'catalog',
      options,
      price: scooter?.price ?? 0,
      range: scooter?.range ?? 0,
    };
  }
  const hasManual = Array.isArray(scooter?.variants) && scooter.variants.length > 0;
  if (hasManual) {
    return { mode: 'custom', options: [], price: scooter?.price ?? 0, range: scooter?.range ?? 0 };
  }
  return {
    mode: catalog?.length ? 'catalog' : 'custom',
    options: [],
    price: scooter?.price ?? 0,
    range: scooter?.range ?? 0,
  };
}
