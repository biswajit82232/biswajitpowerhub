import { useState } from 'react';
import { Battery, ChevronDown, ChevronUp, Plus, Save, Trash2 } from 'lucide-react';
import { AdminSEO } from '@/components/admin/AdminSEO';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminToggle } from '@/components/admin/AdminToggle';
import { Field, Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { getBatteryCatalog, saveBatteryCatalog } from '@/features/batteries/batteryService';
import {
  addBatteryToLinkedScooters,
  adoptCatalogOnAllScooters,
  getScooters,
  resyncCatalogScooters,
} from '@/features/scooters/scooterService';
import { BATTERIES } from '@/data/batteries';
import {
  adoptionPreview,
  batteryCapacityLabel,
  formatExtraKm,
  formatExtraPrice,
} from '@/lib/batteryPricing';
import { formatINR, slugify } from '@/lib/utils';
import { isSupabaseConfigured } from '@/lib/supabase';

const EMPTY = {
  name: '',
  voltage: 48,
  ah: '',
  warranty: '',
  extraPrice: 0,
  extraKm: 0,
};

function uniqueBatteryId(name, batteries, editingId) {
  if (editingId) return editingId;
  const base = slugify(name) || `battery-${Date.now()}`;
  const used = new Set(batteries.map((battery) => battery.id));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

function modelsUsing(batteryId, scooters) {
  return (scooters || []).filter((scooter) => {
    if ((scooter.batteryOptions || []).some((opt) => opt.id === batteryId)) return true;
    return (scooter.variants || []).some((variant) => variant.id === batteryId);
  });
}

export default function AdminBatteries() {
  const { toast } = useToast();
  const { data, loading, refetch } = useAsync(() => getBatteryCatalog(), []);
  const { data: scooters, refetch: refetchScooters } = useAsync(() => getScooters(), []);
  const batteries = data || [];
  const [draft, setDraft] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [offerOnAll, setOfferOnAll] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const examplePrice = 38999 + (Number(draft.extraPrice) || 0);
  const exampleRange = 50 + (Number(draft.extraKm) || 0);

  const resetDraft = () => {
    setDraft(EMPTY);
    setEditingId(null);
    setOfferOnAll(true);
  };

  const guard = () => {
    if (!isSupabaseConfigured) {
      toast('Connect Supabase to save batteries.', 'error');
      return false;
    }
    return true;
  };

  const persist = async (next, { batteryId, offer } = {}) => {
    await saveBatteryCatalog(next);
    if (offer && batteryId) await addBatteryToLinkedScooters(batteryId);
    await resyncCatalogScooters();
    await refetch();
    await refetchScooters();
  };

  const onSave = async (e) => {
    e.preventDefault();
    if (!guard()) return;
    const name = draft.name.trim();
    const voltage = Number(draft.voltage);
    const ah = Number(draft.ah);
    if (!name) {
      toast('Enter a battery name.', 'error');
      return;
    }
    if (!(voltage > 0) || !(ah > 0)) {
      toast('Enter the voltage and the Ah.', 'error');
      return;
    }
    const id = uniqueBatteryId(name, batteries, editingId);
    const sort = editingId
      ? (batteries.find((battery) => battery.id === editingId)?.sort ?? batteries.length)
      : batteries.length;
    const entry = {
      id,
      name,
      voltage,
      ah,
      warranty: draft.warranty.trim(),
      extraPrice: Math.round(Number(draft.extraPrice) || 0),
      extraKm: Math.round(Number(draft.extraKm) || 0),
      sort,
    };
    const next = editingId
      ? batteries.map((battery) => (battery.id === editingId ? entry : battery))
      : [...batteries, entry];
    setSaving(true);
    try {
      const linked = (scooters || []).filter((scooter) => (scooter.batteryOptions || []).length).length;
      await persist(next, { batteryId: id, offer: !editingId && offerOnAll });
      toast(
        linked
          ? 'Battery saved. Prices updated on scooties that use the list.'
          : 'Battery saved. Preview it on every model when the prices look right.',
        'success',
      );
      resetDraft();
    } catch (err) {
      toast(err.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!confirmDelete || !guard()) return;
    setWorking(true);
    try {
      const next = batteries
        .filter((battery) => battery.id !== confirmDelete.id)
        .map((battery, index) => ({ ...battery, sort: index }));
      await persist(next);
      if (editingId === confirmDelete.id) resetDraft();
      setConfirmDelete(null);
      toast('Battery removed.', 'success');
    } catch (err) {
      toast(err.message || 'Delete failed.', 'error');
    } finally {
      setWorking(false);
    }
  };

  const move = async (index, direction) => {
    if (!guard()) return;
    const target = index + direction;
    if (target < 0 || target >= batteries.length) return;
    const next = [...batteries];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setWorking(true);
    try {
      await persist(next.map((battery, sort) => ({ ...battery, sort })));
    } catch (err) {
      toast(err.message || 'Could not reorder batteries.', 'error');
    } finally {
      setWorking(false);
    }
  };

  const startWithUsualPacks = async () => {
    if (!guard()) return;
    setWorking(true);
    try {
      await persist(BATTERIES);
      toast('Standard and Lithium Pro are ready. Edit the extra price if yours is different.', 'success');
    } catch (err) {
      toast(err.message || 'Could not add batteries.', 'error');
    } finally {
      setWorking(false);
    }
  };

  const applyToAll = async () => {
    if (!guard()) return;
    setWorking(true);
    try {
      const result = await adoptCatalogOnAllScooters();
      await refetchScooters();
      setPreviewOpen(false);
      const removed = result.dropped.reduce((sum, row) => sum + row.packs.length, 0);
      toast(
        removed
          ? `Updated ${result.updated} scooters. ${removed} old pack${removed === 1 ? '' : 's'} removed.`
          : `Updated ${result.updated} scooters. Prices now follow the battery list.`,
        'success',
      );
    } catch (err) {
      toast(err.message || 'Could not update scooters.', 'error');
    } finally {
      setWorking(false);
    }
  };

  const preview = previewOpen ? adoptionPreview(scooters || [], batteries) : [];

  return (
    <>
      <AdminSEO title="Batteries" />
      <AdminHeader
        title="Batteries"
        subtitle="Add each battery once. The website adds the extra price and extra kilometres on every scooty."
      />

      {!isSupabaseConfigured && (
        <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Demo mode — battery changes will not be saved. Connect Supabase first.
        </div>
      )}

      {loading ? (
        <div className="max-w-3xl space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <div className="max-w-3xl space-y-4">
          <section className="rounded-xl bg-surface p-4 ring-1 ring-line shadow-soft sm:rounded-2xl sm:p-6">
            <h2 className="font-display text-lg font-bold text-heading">Your batteries</h2>
            <p className="mt-1 text-sm text-muted">
              One battery should stay at ₹0 extra. That is the pack included in each scooty&apos;s starting price.
            </p>
            {!batteries.length ? (
              <div className="mt-4 rounded-xl bg-surface-alt px-4 py-4">
                <p className="text-sm text-body">
                  Start with the two packs you already sell. Standard is included in the starting price.
                  Lithium Pro adds ₹11,000 and 15 km. Change those numbers if your shop is different.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  className="mt-3"
                  icon={Plus}
                  loading={working}
                  onClick={startWithUsualPacks}
                >
                  Add Standard and Lithium Pro
                </Button>
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {batteries.map((battery, index) => {
                  const used = modelsUsing(battery.id, scooters);
                  return (
                    <li key={battery.id} className="flex items-start gap-2 rounded-xl bg-white p-3 ring-1 ring-line">
                      <div className="flex flex-col">
                        <button
                          type="button"
                          className="rounded-md p-1 text-muted hover:bg-slate-50 disabled:opacity-30"
                          aria-label="Move up"
                          disabled={index === 0 || working}
                          onClick={() => move(index, -1)}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="rounded-md p-1 text-muted hover:bg-slate-50 disabled:opacity-30"
                          aria-label="Move down"
                          disabled={index === batteries.length - 1 || working}
                          onClick={() => move(index, 1)}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-left"
                        onClick={() => {
                          setEditingId(battery.id);
                          setOfferOnAll(false);
                          setDraft({
                            name: battery.name,
                            voltage: battery.voltage,
                            ah: battery.ah,
                            warranty: battery.warranty || '',
                            extraPrice: battery.extraPrice,
                            extraKm: battery.extraKm,
                          });
                        }}
                      >
                        <span className="block text-sm font-bold text-heading">{battery.name}</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {batteryCapacityLabel(battery)}
                          {battery.warranty ? ` · ${battery.warranty}` : ''}
                          {' · '}
                          {formatExtraPrice(battery.extraPrice)}
                          {' · '}
                          {formatExtraKm(battery.extraKm)}
                        </span>
                        <span className="mt-1 block text-[11px] font-medium text-body">
                          {used.length
                            ? `On ${used.map((scooter) => scooter.name).join(', ')}`
                            : 'Not on a scooty yet'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        aria-label={`Delete ${battery.name}`}
                        onClick={() => setConfirmDelete(battery)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <form onSubmit={onSave} className="rounded-xl bg-surface p-4 ring-1 ring-line shadow-soft sm:rounded-2xl sm:p-6">
            <h2 className="font-display text-lg font-bold text-heading">
              {editingId ? 'Edit battery' : 'Add a battery'}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Battery name" required className="sm:col-span-2">
                <Input
                  value={draft.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="Graphene 60"
                  required
                />
              </Field>
              <Field label="Voltage (V)" required>
                <Input type="number" min="1" step="1" value={draft.voltage} onChange={(e) => set('voltage', e.target.value)} required />
              </Field>
              <Field label="Capacity (Ah)" required>
                <Input type="number" min="0.1" step="0.1" value={draft.ah} onChange={(e) => set('ah', e.target.value)} placeholder="60" required />
              </Field>
              <Field label="Warranty">
                <Input value={draft.warranty} onChange={(e) => set('warranty', e.target.value)} placeholder="2 years" />
              </Field>
              <Field label="Extra price (₹)" hint="Added on top of the scooty's starting price. Use 0 for the included pack.">
                <Input type="number" step="100" value={draft.extraPrice} onChange={(e) => set('extraPrice', e.target.value)} />
              </Field>
              <Field label="Extra kilometres" hint="Added on top of the scooty's starting range." className="sm:col-span-2 sm:max-w-xs">
                <Input type="number" step="1" value={draft.extraKm} onChange={(e) => set('extraKm', e.target.value)} />
              </Field>
            </div>
            <p className="mt-3 rounded-xl bg-surface-alt px-3 py-2.5 text-sm text-body">
              {Number(draft.extraPrice) === 0 && Number(draft.extraKm) === 0
                ? 'This pack is included in the scooty’s starting price and starting range.'
                : `On a scooty that starts at ${formatINR(38999)} and 50 km, this pack shows ${formatINR(examplePrice)} and ${exampleRange} km.`}
            </p>
            {!editingId && batteries.length > 0 && (
              <AdminToggle
                className="mt-4"
                checked={offerOnAll}
                onChange={setOfferOnAll}
                label="Offer this battery on every scooty already using the list"
                hint="Models you have not switched over yet stay as they are."
              />
            )}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button type="submit" variant="primary" icon={Save} loading={saving}>
                {editingId ? 'Save battery' : 'Add battery'}
              </Button>
              {editingId && (
                <Button type="button" variant="secondary" onClick={resetDraft}>
                  Cancel
                </Button>
              )}
            </div>
          </form>

          <section className="rounded-xl bg-surface p-4 ring-1 ring-line shadow-soft sm:rounded-2xl sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Battery className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-heading">Put these batteries on every scooty</h2>
                <p className="mt-1 text-sm text-muted">
                  You will not have to open each model and retype the packs. A price you already saved
                  stays if it does not match the extra. Any pack that is not in this list is removed.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="primary"
              className="mt-4"
              disabled={!batteries.length || !scooters}
              onClick={() => setPreviewOpen(true)}
            >
              Preview on every model
            </Button>
          </section>
        </div>
      )}

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Prices after the switch" size="lg">
        <div className="space-y-3">
          <p className="text-sm text-muted">
            New packs use the extra price. Packs marked “kept” stay at the price already saved on that model.
          </p>
          <ul className="max-h-[50vh] space-y-3 overflow-y-auto">
            {preview.map((model) => (
              <li key={model.id} className="rounded-xl bg-surface-alt px-3 py-3">
                <p className="text-sm font-bold text-heading">{model.name}</p>
                {model.dropped.length > 0 && (
                  <p className="mt-1 text-xs font-medium text-amber-700">
                    Removes: {model.dropped.join(', ')}
                  </p>
                )}
                <ul className="mt-2 space-y-1">
                  {model.packs.map((pack) => (
                    <li key={pack.id} className="text-sm text-body">
                      {pack.name} · {formatINR(pack.price)} · {pack.range} km
                      {pack.customPrice || pack.customRange ? ' · kept' : ''}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="secondary" fullWidth onClick={() => setPreviewOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="primary" fullWidth loading={working} onClick={applyToAll}>
              Update every scooty
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Remove this battery?" size="sm">
        <p className="text-sm text-body">
          Remove <span className="font-bold text-heading">{confirmDelete?.name}</span>? Scooters that offer it
          will drop this pack. The other packs stay.
        </p>
        <div className="mt-4 flex gap-3">
          <Button type="button" variant="secondary" fullWidth onClick={() => setConfirmDelete(null)}>
            Cancel
          </Button>
          <Button type="button" variant="danger" fullWidth loading={working} onClick={onDelete}>
            Remove
          </Button>
        </div>
      </Modal>
    </>
  );
}
