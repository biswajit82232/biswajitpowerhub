const MISSING = /^(?:[-–—\s]+|n\/?a|unknown|not (?:available|specified)|tbd|none|0)$/i;

export function knownDetailText(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  return text && !MISSING.test(text) ? text : null;
}

export function positiveDetailNumber(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:\.\d+)?$/.test(value.trim()))) return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

/** Use a stated amp-hour capacity only; never parse, normalize, or infer voltage. */
export function modelDetailCapacity(pack) {
  const direct = positiveDetailNumber(pack?.ah);
  if (direct != null) return direct;
  const matches = [...(knownDetailText(pack?.batteryCapacity) || '').matchAll(/(?:^|[\s/·(])(\d+(?:\.\d+)?)\s*ah\b/gi)];
  return matches.length === 1 ? positiveDetailNumber(matches[0][1]) : null;
}

/** Pack range/capacity must never fall back to another pack's specs. */
export function getModelDetailFacts(scooter, display) {
  const pack = display.invalidVariantSelection ? null : display.selectedVariant || scooter;
  return {
    range: positiveDetailNumber(pack?.range),
    topSpeed: positiveDetailNumber(scooter.topSpeed),
    capacity: modelDetailCapacity(pack),
    selectedBatteryWarranty: display.invalidVariantSelection ? null : knownDetailText(display.selectedVariant?.batteryWarranty),
  };
}
