import { useMemo } from 'react';
import { Plus, Trash2, Copy } from 'lucide-react';
import { Field, Input, Select } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { AdminToggle } from '@/components/admin/AdminToggle';
import {
  CHEMISTRY_PRESETS,
  QUICK_ADD_PRESETS,
  buildCapacityString,
  estimateChargingTime,
  estimateRangeKm,
  normalizeVariantFields,
  summarizePack,
} from '@/lib/batteryPack';
import {
  createUniversalPack,
  defaultUniversalPacks,
} from '@/lib/universalBatteryPacks';
import { formatINR } from '@/lib/utils';

function PackCard({ pack, scooters, onChange, onRemove, onDuplicate }) {
  const normalized = normalizeVariantFields(pack);
  const summary = summarizePack({
    ...normalized,
    price: pack.defaultPrice,
    range: pack.defaultRange,
  });

  const patch = (partial) => {
    const next = { ...pack, ...partial };
    if (
      partial.voltage !== undefined
      || partial.ah !== undefined
      || partial.chemistryId !== undefined
    ) {
      const voltage = partial.voltage !== undefined ? partial.voltage : next.voltage;
      const ah = partial.ah !== undefined ? partial.ah : next.ah;
      next.batteryCapacity = buildCapacityString(voltage, ah, next.batteryCapacity);
      if (partial.chemistryId) {
        const chem = CHEMISTRY_PRESETS.find((c) => c.id === partial.chemistryId);
        if (chem) {
          next.batteryType = next.batteryType || chem.batteryType;
          next.batteryWarranty = next.batteryWarranty || chem.warranty;
        }
      }
      if (!Number(next.defaultRange) || next.rangeEstimated) {
        const estimated = estimateRangeKm({
          voltage: Number(voltage),
          ah: Number(ah),
          chemistryId: next.chemistryId,
        });
        if (estimated) {
          next.defaultRange = estimated;
          next.rangeEstimated = true;
        }
      }
      if (!next.chargingHint) {
        next.chargingHint = estimateChargingTime(ah);
      }
    }
    onChange(createUniversalPack(next));
  };

  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-line sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-heading">
          {pack.name?.trim() || 'Untitled pack'}
        </p>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={onDuplicate}>
            <Copy className="mr-1 h-3.5 w-3.5" />
            Duplicate
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            <Trash2 className="mr-1 h-3.5 w-3.5" />
            Remove
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Name" required>
          <Input value={pack.name || ''} onChange={(e) => patch({ name: e.target.value })} placeholder="Standard" />
        </Field>
        <Field label="Chemistry">
          <Select
            value={pack.chemistryId || ''}
            onChange={(e) => patch({ chemistryId: e.target.value })}
          >
            <option value="">Select</option>
            {CHEMISTRY_PRESETS.map((chem) => (
              <option key={chem.id} value={chem.id}>{chem.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Voltage (V)">
          <Input type="number" value={pack.voltage ?? ''} onChange={(e) => patch({ voltage: e.target.value })} />
        </Field>
        <Field label="Ah">
          <Input type="number" value={pack.ah ?? ''} onChange={(e) => patch({ ah: e.target.value })} />
        </Field>
        <Field label="Capacity">
          <Input value={pack.batteryCapacity || ''} onChange={(e) => patch({ batteryCapacity: e.target.value })} placeholder="48V / 24Ah" />
        </Field>
        <Field label="Battery type">
          <Input value={pack.batteryType || ''} onChange={(e) => patch({ batteryType: e.target.value })} />
        </Field>
        <Field label="Default price (₹)" hint="Used unless a scooter overrides it">
          <Input type="number" value={pack.defaultPrice ?? 0} onChange={(e) => patch({ defaultPrice: e.target.value })} />
        </Field>
        <Field label="Default range (km)">
          <Input
            type="number"
            value={pack.defaultRange ?? 0}
            onChange={(e) => patch({ defaultRange: e.target.value, rangeEstimated: false })}
          />
        </Field>
        <Field label="Battery warranty">
          <Input value={pack.batteryWarranty || ''} onChange={(e) => patch({ batteryWarranty: e.target.value })} />
        </Field>
      </div>

      <p className="mt-3 text-xs text-muted">{summary.label}</p>

      <div className="mt-4 space-y-3 border-t border-line pt-3">
        <AdminToggle
          checked={pack.enabled !== false}
          onChange={(v) => patch({ enabled: v })}
          label="Enabled"
          hint="Off = hidden from every scooter"
        />
        <AdminToggle
          checked={pack.appliesToAll !== false}
          onChange={(v) => patch({ appliesToAll: v, scooterIds: v ? [] : pack.scooterIds || [] })}
          label="Auto-add to all models"
          hint="On = every scooter gets this pack. Off = pick models below."
        />
        {pack.appliesToAll === false ? (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Supported scooters
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {(scooters || []).map((scooter) => {
                const checked = (pack.scooterIds || []).includes(scooter.id);
                return (
                  <li key={scooter.id}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-surface-alt px-3 py-2 text-sm text-ink ring-1 ring-line">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const ids = new Set(pack.scooterIds || []);
                          if (e.target.checked) ids.add(scooter.id);
                          else ids.delete(scooter.id);
                          patch({ scooterIds: [...ids] });
                        }}
                      />
                      <span className="min-w-0 truncate">{scooter.name}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="text-xs text-muted">
            Applies to all models. Open a scooter in Inventory to override price/range or switch to a custom pack list.
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Admin catalog of universal battery packs.
 */
export function UniversalBatteryCatalogEditor({
  packs = [],
  scooters = [],
  onChange,
}) {
  const list = useMemo(() => packs || [], [packs]);

  const setPacks = (next) => {
    onChange(typeof next === 'function' ? next(list) : next);
  };

  const addFromPreset = (preset) => {
    setPacks((current) => [
      ...current,
      createUniversalPack({
        ...preset,
        id: `${preset.id || 'pack'}-${Date.now().toString(36)}`,
        defaultPrice: 0,
        defaultRange: 0,
        appliesToAll: true,
      }),
    ]);
  };

  const seedDefaults = () => {
    if (list.length) return;
    setPacks(defaultUniversalPacks());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {QUICK_ADD_PRESETS.map((preset) => (
          <Button key={preset.id} type="button" variant="secondary" size="sm" onClick={() => addFromPreset(preset)}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            {preset.name}
          </Button>
        ))}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            setPacks((current) => [
              ...current,
              createUniversalPack({ name: '', appliesToAll: true, defaultPrice: 0 }),
            ])
          }
        >
          <Plus className="mr-1 h-3.5 w-3.5" />
          Blank pack
        </Button>
        {!list.length ? (
          <Button type="button" variant="secondary" size="sm" onClick={seedDefaults}>
            Seed Standard + Lithium Pro
          </Button>
        ) : null}
      </div>

      {!list.length ? (
        <p className="rounded-xl bg-white px-3 py-3 text-sm text-muted ring-1 ring-line">
          No universal packs yet. Add Standard / Lithium Pro once — they auto-attach to every scooter.
          Then open a model to override price or limit which packs it sells.
        </p>
      ) : (
        <div className="space-y-3">
          {list.map((pack, index) => (
            <PackCard
              key={pack.id || `pack-${index}`}
              pack={pack}
              scooters={scooters}
              onChange={(next) =>
                setPacks((current) => current.map((item, i) => (i === index ? next : item)))
              }
              onDuplicate={() =>
                setPacks((current) => [
                  ...current,
                  createUniversalPack({
                    ...pack,
                    id: `${pack.id || 'pack'}-copy-${Date.now().toString(36)}`,
                    name: `${pack.name || 'Pack'} copy`,
                  }),
                ])
              }
              onRemove={() => setPacks((current) => current.filter((_, i) => i !== index))}
            />
          ))}
        </div>
      )}

      <p className="text-xs text-muted">
        Tip: set a default price here ({list[0]?.defaultPrice ? formatINR(list[0].defaultPrice) : '₹…'}), then tweak per scooter in Inventory if a model is cheaper or dearer.
      </p>
    </div>
  );
}

