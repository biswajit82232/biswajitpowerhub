import { ChevronDown, ChevronUp, Copy, Plus, Trash2, Wand2 } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import {
  CHEMISTRY_PRESETS,
  QUICK_ADD_PRESETS,
  buildCapacityString,
  createEmptyPack,
  createPackFromQuickPreset,
  estimateRangeKm,
  getChemistry,
  normalizeVariantFields,
  referencePackForEstimate,
  summarizePack,
} from '@/lib/batteryPack';

function PackPreview({ pack }) {
  const summary = summarizePack(pack);
  return (
    <p className="mt-3 rounded-xl bg-surface-alt/80 px-3 py-2 text-xs font-medium text-muted ring-1 ring-line">
      {summary.label}
    </p>
  );
}

export function BatteryPackEditor({ packs = [], onChange, basePrice = 0 }) {
  const updatePacks = (next) => onChange(next);

  const setPack = (index, patch) => {
    const next = packs.map((pack, i) => {
      if (i !== index) return pack;
      return normalizeVariantFields({ ...pack, ...patch });
    });
    updatePacks(next);
  };

  const applyChemistry = (index, chemistryId) => {
    const pack = packs[index] || {};
    const chem = getChemistry(chemistryId);
    if (!chem) {
      setPack(index, { chemistryId });
      return;
    }

    const prevChem = getChemistry(pack.chemistryId);
    const typeLooksDefault =
      !pack.batteryType
      || pack.batteryType === prevChem?.batteryType
      || pack.batteryType === 'Standard battery';
    const warrantyLooksDefault =
      !pack.batteryWarranty || pack.batteryWarranty === prevChem?.warranty;

    setPack(index, {
      chemistryId,
      batteryType: typeLooksDefault ? chem.batteryType : pack.batteryType,
      batteryWarranty: warrantyLooksDefault ? chem.warranty : pack.batteryWarranty,
      name: pack.name || chem.label,
    });
  };

  const applyVoltageAh = (index, voltage, ah) => {
    const pack = packs[index] || {};
    const batteryCapacity = buildCapacityString(voltage, ah, pack.batteryCapacity);
    const nextPatch = { voltage, ah, batteryCapacity };

    const shouldEstimate = !Number(pack.range) || pack.rangeEstimated;

    if (shouldEstimate && Number(ah) > 0 && Number(voltage) > 0) {
      const reference = referencePackForEstimate(packs, index);
      const estimated = estimateRangeKm({
        voltage: Number(voltage),
        ah: Number(ah),
        chemistryId: pack.chemistryId,
        referencePack: reference,
      });
      if (estimated != null) {
        nextPatch.range = estimated;
        nextPatch.rangeEstimated = true;
      }
    }

    setPack(index, nextPatch);
  };

  const estimatePackRange = (index) => {
    const pack = normalizeVariantFields(packs[index] || {});
    const reference = referencePackForEstimate(packs, index);
    const estimated = estimateRangeKm({
      voltage: Number(pack.voltage),
      ah: Number(pack.ah),
      chemistryId: pack.chemistryId,
      referencePack: reference,
    });
    if (estimated == null) return;
    setPack(index, { range: estimated, rangeEstimated: true });
  };

  const addPack = (seed) => {
    const pack = seed
      ? createPackFromQuickPreset(seed, {
        price: packs.length === 0 ? (Number(basePrice) || 0) : 0,
      })
      : createEmptyPack({
        name: packs.length === 0 ? 'Standard' : packs.length === 1 ? 'Lithium Pro' : '',
        price: packs.length === 0 ? (Number(basePrice) || 0) : 0,
        voltage: 48,
        chemistryId: packs.length === 0 ? 'lead-acid' : packs.length === 1 ? 'lithium-pro' : '',
        batteryType: packs.length === 0
          ? 'Standard battery'
          : packs.length === 1
            ? 'Lithium Pro battery'
            : '',
        batteryWarranty: packs.length === 0 ? '6 months' : packs.length === 1 ? '1 year' : '',
        ah: packs.length === 0 ? 24 : packs.length === 1 ? 40 : '',
      });
    updatePacks([...packs, pack]);
  };

  const duplicatePack = (index) => {
    const source = normalizeVariantFields(packs[index] || {});
    const copy = createEmptyPack({
      ...source,
      id: '',
      name: source.name ? `${source.name} copy` : '',
    });
    const next = [...packs];
    next.splice(index + 1, 0, copy);
    updatePacks(next);
  };

  const removePack = (index) => {
    updatePacks(packs.filter((_, i) => i !== index));
  };

  const movePack = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= packs.length) return;
    const next = [...packs];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    updatePacks(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {QUICK_ADD_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => addPack(preset)}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-heading ring-1 ring-line transition hover:ring-brand-300"
          >
            + {preset.name}
          </button>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={() => addPack(null)}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          Blank pack
        </Button>
      </div>

      {!packs.length ? (
        <p className="rounded-xl bg-white px-3 py-2.5 text-sm text-muted ring-1 ring-line">
          No packs yet — price &amp; battery above are used on the website. Quick-add a
          Standard + Lithium Pro pair, or start with a blank pack.
        </p>
      ) : (
        <div className="space-y-3">
          {packs.map((raw, index) => {
            const pack = normalizeVariantFields(raw);
            const title = pack.name?.trim() || `Battery pack ${index + 1}`;

            return (
              <div key={pack.id || `pack-${index}`} className="rounded-xl bg-white p-3 ring-1 ring-line sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-heading">{title}</p>
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => movePack(index, -1)}
                      disabled={index === 0}
                      aria-label="Move up"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => movePack(index, 1)}
                      disabled={index === packs.length - 1}
                      aria-label="Move down"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => duplicatePack(index)}>
                      <Copy className="mr-1 h-3.5 w-3.5" />
                      Duplicate
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => removePack(index)}>
                      <Trash2 className="mr-1 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Pack name" required>
                    <Input
                      value={pack.name}
                      onChange={(e) => setPack(index, { name: e.target.value })}
                      placeholder={index === 0 ? 'Standard' : 'Lithium Pro'}
                    />
                  </Field>
                  <Field label="Chemistry">
                    <Select
                      value={pack.chemistryId || ''}
                      onChange={(e) => applyChemistry(index, e.target.value)}
                    >
                      <option value="">Select chemistry</option>
                      {CHEMISTRY_PRESETS.map((chem) => (
                        <option key={chem.id} value={chem.id}>{chem.label}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Voltage (V)">
                    <Input
                      type="number"
                      value={pack.voltage}
                      onChange={(e) => applyVoltageAh(index, e.target.value, pack.ah)}
                      placeholder="48"
                    />
                  </Field>
                  <Field label="Capacity (Ah)">
                    <Input
                      type="number"
                      value={pack.ah}
                      onChange={(e) => applyVoltageAh(index, pack.voltage, e.target.value)}
                      placeholder="24"
                    />
                  </Field>
                  <Field label="Price (₹)" required>
                    <Input
                      type="number"
                      value={pack.price}
                      onChange={(e) => setPack(index, { price: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="Range (km)"
                    hint={pack.rangeEstimated ? 'Estimated from pack energy' : undefined}
                  >
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        value={pack.range}
                        onChange={(e) => setPack(index, {
                          range: e.target.value,
                          rangeEstimated: false,
                        })}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="shrink-0"
                        onClick={() => estimatePackRange(index)}
                      >
                        <Wand2 className="mr-1 h-3.5 w-3.5" />
                        Estimate
                      </Button>
                    </div>
                  </Field>
                  <Field label="Battery type">
                    <Input
                      value={pack.batteryType}
                      onChange={(e) => setPack(index, { batteryType: e.target.value })}
                      placeholder="Standard battery"
                    />
                  </Field>
                  <Field label="Battery warranty">
                    <Input
                      value={pack.batteryWarranty}
                      onChange={(e) => setPack(index, { batteryWarranty: e.target.value })}
                      placeholder="6 months"
                    />
                  </Field>
                </div>

                <p className="mt-2 text-[11px] text-muted">
                  Capacity string:{' '}
                  <span className="font-semibold text-heading">
                    {pack.batteryCapacity || '—'}
                  </span>
                </p>
                <PackPreview pack={pack} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
