import { useMemo, useState } from 'react';
import { Plus, Bike, RefreshCw } from 'lucide-react';
import { AdminSEO } from '@/components/admin/AdminSEO';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AsyncError } from '@/components/admin/AsyncError';
import { CompactInventoryList, CompactInventoryItem } from '@/components/admin/CompactInventoryList';
import { InventoryRowActions } from '@/components/admin/InventoryRowActions';
import {
  InventoryToolbar,
  InventoryStockSelect,
} from '@/components/admin/InventoryToolbar';
import { filterInventoryItems, countByStock } from '@/lib/inventoryList';
import Button from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ScooterImage } from '@/components/common/ScooterImage';
import { ScooterForm } from '@/features/scooters/ScooterForm';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { getScooters, upsertScooter, deleteScooter, updateStock } from '@/features/scooters/scooterService';
import { isSupabaseConfigured } from '@/lib/supabase';
import { formatINR } from '@/lib/utils';
import {
  formatRangeRange,
  formatVariantNames,
  getScooterVariants,
  getStartingPrice,
} from '@/lib/scooterVariants';
import { useSite } from '@/context/SiteSettingsContext';
import { normalizeScooterBatteryConfig } from '@/lib/universalBatteryPacks';

export default function LegacyInventory() {
  const { toast } = useToast();
  const { site, loading: siteLoading, settingsVerified, saveSiteSettings, refresh: refreshSite } = useSite();
  const { data: scooters, loading, error, refetch } = useAsync(() => getScooters(), []);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [stockSaving, setStockSaving] = useState({});
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');

  const counts = useMemo(() => countByStock(scooters), [scooters]);
  const filtered = useMemo(
    () =>
      filterInventoryItems(scooters, {
        search,
        stockFilter,
        getSearchText: (s) =>
          [s.name, s.brand, s.tagline, formatVariantNames(s)].filter(Boolean).join(' '),
      }),
    [scooters, search, stockFilter],
  );

  const guard = () => {
    if (!isSupabaseConfigured) {
      toast('Connect Supabase to manage inventory.', 'error');
      return false;
    }
    return true;
  };

  const openNew = () => {
    if (siteLoading || !settingsVerified) {
      toast('Battery and pricing settings are still loading or unavailable. Refresh settings before editing inventory.', 'error');
      refreshSite();
      return;
    }
    if (!guard()) return;
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (s) => {
    if (siteLoading || !settingsVerified) {
      toast('Battery and pricing settings are still loading or unavailable. Refresh settings before editing inventory.', 'error');
      refreshSite();
      return;
    }
    if (!guard()) return;
    setEditing(s);
    setOpen(true);
  };

  const handleSave = async (payload) => {
    if (saving) return;
    setSaving(true);
    let inventoryRecordSaved = false;
    try {
      const { packConfig, componentPricing, ...scooterPayload } = payload;
      await upsertScooter(scooterPayload);
      inventoryRecordSaved = true;
      const currentPackConfig = site.scooterBatteryConfig?.[scooterPayload.id];
      const packConfigChanged = packConfig && JSON.stringify(packConfig) !== JSON.stringify(currentPackConfig || { mode: 'inherit', packIds: [], overrides: {} });
      const componentPricingChanged = JSON.stringify(componentPricing) !== JSON.stringify(site.componentPricing);
      if (scooterPayload.id && (packConfigChanged || componentPricingChanged)) {
        const nextConfig = normalizeScooterBatteryConfig({
          ...(site.scooterBatteryConfig || {}),
          ...(packConfigChanged ? { [scooterPayload.id]: packConfig } : {}),
        });
        await saveSiteSettings({
          ...site,
          scooterBatteryConfig: nextConfig,
          componentPricing: componentPricing || site.componentPricing,
        });
      }
      toast('Scooter saved.', 'success');
      setOpen(false);
      refetch();
    } catch (e) {
      toast(
        inventoryRecordSaved
          ? `Model details saved, but shared battery or pricing settings were not saved: ${e.message || 'Save failed.'} Public component pricing stays on its last saved version; reload settings and retry.`
          : (e.message || 'Save failed.'),
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete?.id || deleting) return;
    setDeleting(true);
    try {
      await deleteScooter(confirmDelete.id);
      toast('Scooter deleted.', 'success');
      setConfirmDelete(null);
      refetch();
    } catch (e) {
      toast(e.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleStock = async (id, stock) => {
    if (stockSaving[id]) return;
    if (!guard()) return;
    setStockSaving((current) => ({ ...current, [id]: true }));
    try {
      await updateStock(id, stock);
      toast('Stock updated.', 'success');
      refetch();
    } catch (e) {
      toast(e.message || 'Update failed.', 'error');
    } finally {
      setStockSaving((current) => ({ ...current, [id]: false }));
    }
  };

  const hasItems = (scooters?.length || 0) > 0;
  const emptyFiltered = hasItems && filtered.length === 0;

  return (
    <>
      <AdminSEO title="Inventory" />
      <AdminHeader
        title="Inventory"
        subtitle={`${counts.all} models · manage scooters, battery packs & stock`}
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button to="/admin/batteries" variant="secondary" className="w-full sm:w-auto">
              Battery packs
            </Button>
            <Button to="/admin/vyapar" variant="secondary" icon={RefreshCw} className="w-full sm:w-auto">
              Vyapar Sync
            </Button>
            <Button variant="primary" icon={Plus} onClick={openNew} className="w-full sm:w-auto">
              Add Scooter
            </Button>
          </div>
        }
      />

      {!isSupabaseConfigured && (
        <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
          Demo mode — showing seed data. Connect Supabase to add, edit, or delete scooters.
        </div>
      )}

      <AsyncError error={error} onRetry={refetch} />

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : error ? null : !hasItems ? (
        <EmptyState
          icon={Bike}
          title="No scooters yet"
          description="Add your first scooter model, or sync from Vyapar."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" icon={Plus} onClick={openNew}>
                Add Scooter
              </Button>
              <Button to="/admin/vyapar" variant="secondary" icon={RefreshCw}>
                Vyapar Sync
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <InventoryToolbar
            search={search}
            onSearchChange={setSearch}
            stockFilter={stockFilter}
            onStockFilterChange={setStockFilter}
            searchPlaceholder="Search by name, brand, or battery pack…"
            counts={counts}
          />

          {emptyFiltered ? (
            <EmptyState
              icon={Bike}
              title="No matches"
              description="Try a different search or stock filter."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setStockFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <CompactInventoryList>
              {filtered.map((s) => {
                const variants = getScooterVariants(s);
                const startingPrice = getStartingPrice(s);
                const componentMode = site.componentPricing?.models?.[s.id]?.mode === 'components';
                const meta = [
                  startingPrice > 0 ? `From ${formatINR(startingPrice)}` : (componentMode ? 'Bundle price unavailable' : null),
                  formatRangeRange(s),
                  s.topSpeed != null ? `${s.topSpeed} km/h` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <CompactInventoryItem
                    key={s.id}
                    image={
                      <ScooterImage
                        src={s.images?.[0]}
                        hue={s.hue}
                        name={s.name}
                        alt={s.name}
                        className="h-12 w-14 rounded-xl object-cover sm:h-14 sm:w-16"
                      />
                    }
                    title={s.name}
                    meta={meta}
                    tags={
                      <>
                        {variants.map((v) => (
                          <span
                            key={v.id || v.name}
                            className="inline-flex items-center rounded-md bg-[#F6F7F4] px-1.5 py-0.5 text-[10px] font-semibold text-ink ring-1 ring-line"
                          >
                            {v.name || v.batteryType || 'Pack'}
                            {Number(v.price) > 0 ? (
                              <span className="ml-1 font-bold text-brand-700">{formatINR(v.price)}{startingPrice === Number(v.price) ? ' · From' : ''}</span>
                            ) : <span className="ml-1 text-muted">price unavailable</span>}
                          </span>
                        ))}
                        {s.featured && (
                          <Badge tone="brand" className="px-1.5 py-0 text-[10px]">
                            Featured
                          </Badge>
                        )}
                        {s.isBudget && (
                          <Badge tone="success" className="px-1.5 py-0 text-[10px]">
                            Budget
                          </Badge>
                        )}
                        {s.isPremium && (
                          <Badge tone="brand" className="px-1.5 py-0 text-[10px]">
                            Premium
                          </Badge>
                        )}
                        {s.noLicence && (
                          <Badge tone="success" className="px-1.5 py-0 text-[10px]">
                            No Licence
                          </Badge>
                        )}
                      </>
                    }
                    stockSelect={
                      <InventoryStockSelect
                        value={s.stock}
                        disabled={Boolean(stockSaving[s.id])}
                        onChange={(e) => handleStock(s.id, e.target.value)}
                      />
                    }
                    actions={
                      <InventoryRowActions
                        onEdit={() => openEdit(s)}
                      />
                    }
                  />
                );
              })}
            </CompactInventoryList>
          )}
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.name}` : 'Add Scooter'} size="xl">
        <ScooterForm
          initial={editing}
          componentPricing={site.componentPricing}
          packConfig={
            editing?.id
              ? site.scooterBatteryConfig?.[editing.id]
              : { mode: 'inherit', packIds: [], overrides: {} }
          }
          onSubmit={handleSave}
          onRequestDelete={() => {
            if (guard() && editing) {
              setOpen(false);
              setConfirmDelete(editing);
            }
          }}
          onCancel={() => setOpen(false)}
          saving={saving}
        />
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete scooter?" size="sm">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <Bike className="h-7 w-7" />
          </span>
          <p className="text-sm text-body">
            Delete <span className="font-bold text-heading">{confirmDelete?.name}</span>? This cannot be undone.
          </p>
          <div className="mt-2 flex w-full gap-3">
            <Button variant="secondary" fullWidth onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" fullWidth onClick={handleDelete} loading={deleting} disabled={deleting}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
