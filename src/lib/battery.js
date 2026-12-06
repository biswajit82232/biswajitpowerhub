/**
 * Parse and format battery capacity strings like "48V / 24Ah".
 * Falls back to a plain number when already in kWh for parseBatteryKwh*.
 */

/** @returns {{ voltage: number, ah: number } | null} */
export function parseCapacityParts(capacity) {
  const text = String(capacity || '').trim();
  if (!text) return null;

  const voltAh = text.match(/(\d+(?:\.\d+)?)\s*V\s*[/\s·,]+\s*(\d+(?:\.\d+)?)\s*Ah/i);
  if (voltAh) {
    return { voltage: Number(voltAh[1]), ah: Number(voltAh[2]) };
  }

  const ahOnly = text.match(/^(\d+(?:\.\d+)?)\s*Ah$/i);
  if (ahOnly) {
    return { voltage: 48, ah: Number(ahOnly[1]) };
  }

  return null;
}

export function formatCapacity(voltage, ah) {
  const v = Number(voltage);
  const a = Number(ah);
  if (!Number.isFinite(v) || !Number.isFinite(a) || v <= 0 || a <= 0) return '';
  return `${v}V / ${a}Ah`;
}

/** Watt-hours from voltage + Ah. */
export function capacityWh(voltage, ah) {
  const v = Number(voltage);
  const a = Number(ah);
  if (!Number.isFinite(v) || !Number.isFinite(a) || v <= 0 || a <= 0) return null;
  return v * a;
}

/** Watt-hours from a capacity string (or voltage/ah object). */
export function capacityWhFromCapacity(capacity) {
  if (capacity && typeof capacity === 'object') {
    return capacityWh(capacity.voltage, capacity.ah);
  }
  const parts = parseCapacityParts(capacity);
  return parts ? capacityWh(parts.voltage, parts.ah) : null;
}

/**
 * Parse battery capacity strings like "48V / 24Ah" into kWh.
 * Falls back to a plain number when already in kWh.
 */
export function parseBatteryKwhOrNull(capacity) {
  if (typeof capacity === 'number' && Number.isFinite(capacity) && capacity > 0) {
    return capacity;
  }

  const text = String(capacity || '').trim();
  if (!text) return null;

  const fromParts = capacityWhFromCapacity(text);
  if (fromParts != null) return fromParts / 1000;

  const kwh = text.match(/([\d.]+)\s*kWh/i);
  if (kwh) return Number(kwh[1]);

  const plain = text.match(/^([\d.]+)$/);
  return plain ? Number(plain[1]) : null;
}

export function parseBatteryKwh(capacity) {
  return parseBatteryKwhOrNull(capacity) ?? 1.5;
}
