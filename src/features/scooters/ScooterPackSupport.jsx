import { Link } from 'react-router-dom';
import { Field, Input } from '@/components/ui/Input';
import { AdminToggle } from '@/components/admin/AdminToggle';
import { useSite } from '@/context/SiteSettingsContext';
import {
  getUniversalBatteryPacks,
  normalizeScooterBatteryConfig,
  packIdsForScooter,
} from '@/lib/universalBatteryPacks';
import { formatINR } from '@/lib/utils';

/**
 * Per-scooter: inherit all auto packs, or pick a custom list + price/range overrides.
 */
export function ScooterPackSupport({
  scooterId,
  scooterName,
  config,
  onChange,
  componentPricingEnabled = false,
}) {
  const { site } = useSite();
  const packs = (site.batteryPacks?.length ? site.batteryPacks : getUniversalBatteryPacks()) || [];
  const normalized = normalizeScooterBatteryConfig({
    [scooterId]: config || { mode: 'inherit', packIds: [], overrides: {} },
  })[scooterId] || { mode: 'inherit', packIds: [], overrides: {} };

  if (!packs.length) {
    return (
      <div className="rounded-xl bg-white px-3 py-3 text-sm text-muted ring-1 ring-line">
        No universal packs yet.{' '}
        <Link to="/admin/batteries" className="font-semibold text-ink underline-offset-2 hover:underline">
          Add battery packs
        </Link>{' '}
        — they will auto-attach to this model.
      </div>
    );
  }

  const effectiveIds = packIdsForScooter(
    scooterId,
    packs,
    { [scooterId]: normalized },
  );

  const patch = (partial) => {
    onChange({
      ...normalized,
      ...partial,
      overrides: partial.overrides || normalized.overrides || {},
    });
  };

  const setOverride = (packId, key, value) => {
    const overrides = { ...(normalized.overrides || {}) };
    const current = { ...(overrides[packId] || {}) };
    if (value === '' || value === null || value === undefined) {
      delete current[key];
    } else {
      current[key] = value;
    }
    if (!Object.keys(current).length) delete overrides[packId];
    else overrides[packId] = current;
    patch({ overrides });
  };

  return (
    <div className="space-y-4">
      <AdminToggle
        checked={normalized.mode !== 'custom'}
        onChange={(inherit) =>
          patch({
            mode: inherit ? 'inherit' : 'custom',
            packIds: inherit
              ? []
              : (normalized.packIds?.length ? normalized.packIds : effectiveIds),
          })
        }
        label="Use universal auto-add rules"
        hint={
          normalized.mode === 'custom'
            ? 'Custom list — only the packs you tick below.'
            : 'Inherits packs marked “auto-add to all” (or packs that list this scooter).'
        }
      />

      <ul className="space-y-3">
        {packs.filter((pack) => pack.enabled !== false).map((pack) => {
          const checked = effectiveIds.includes(String(pack.id));
          const override = normalized.overrides?.[pack.id] || {};
          const lockedOut = normalized.mode !== 'custom' && !checked;

          return (
            <li key={pack.id} className="rounded-xl bg-white p-3 ring-1 ring-line">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    disabled={normalized.mode !== 'custom'}
                    checked={checked}
                    onChange={(e) => {
                      const ids = new Set(normalized.packIds || []);
                      if (e.target.checked) ids.add(String(pack.id));
                      else ids.delete(String(pack.id));
                      patch({ packIds: [...ids] });
                    }}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-heading">{pack.name}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {pack.batteryCapacity || '—'}
                      {pack.batteryType ? ` · ${pack.batteryType}` : ''}
                      {pack.appliesToAll === false ? ' · limited models' : ' · all models'}
                    </span>
                  </span>
                </label>
                <span className="text-xs font-medium text-muted">
                  {componentPricingEnabled
                    ? `Battery-only ${site.componentPricing?.packPrices?.[String(pack.id)] ? formatINR(site.componentPricing.packPrices[String(pack.id)]) : 'not set'}`
                    : `Legacy bundled ${formatINR(pack.defaultPrice || 0)}`}
                </span>
              </div>

              {checked && !lockedOut ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {!componentPricingEnabled ? <Field label={`${scooterName || 'This model'} legacy bundled price (₹)`} hint="Leave blank to use the existing legacy bundled value">
                    <Input type="number" placeholder={String(pack.defaultPrice || '')} value={override.price ?? ''} onChange={(e) => setOverride(pack.id, 'price', e.target.value)} />
                  </Field> : <p className="rounded-lg bg-surface-alt p-3 text-xs text-muted">Shared battery-only amount is managed once in Battery packs. This model&apos;s base is shown above.</p>}
                  <Field label="Range (km)" hint="Leave blank to use catalog default">
                    <Input
                      type="number"
                      placeholder={String(pack.defaultRange || '')}
                      value={override.range ?? ''}
                      onChange={(e) => setOverride(pack.id, 'range', e.target.value)}
                    />
                  </Field>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-muted">
        Manage the shared catalog in{' '}
        <Link to="/admin/batteries" className="font-semibold text-ink underline-offset-2 hover:underline">
          Battery packs
        </Link>
        .
      </p>
    </div>
  );
}
