import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BatteryCharging, Bike, CircleAlert, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { LegacyLiveModelPhotos } from '@/components/admin/SitePhotosEditor';
import { AdminSEO } from '@/components/admin/AdminSEO';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, Input, Select, Textarea } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { ScooterImage } from '@/components/common/ScooterImage';
import { formatINR } from '@/lib/utils';
import {
  calculateBundlePrice,
  isMissingCatalogPublicationTableError,
  isBatteryAvailable,
  normalizeCatalogWorkspace,
  publishedCatalogToScooters,
  slugifyCatalogName,
  STOCK_SORT_ORDER,
  validateCatalogDraft,
} from '@/lib/catalogWorkspace';
import { catalogWorkspaceService } from '@/features/scooters/catalogWorkspaceService';
import { CatalogModelPhotoPicker } from '@/features/scooters/CatalogModelPhotoPicker';
import { catalogModelPhotoUrls, hasValidCatalogModelPhotos, isModelPhotoSlug } from '@/lib/catalogModelPhotos';
import LegacyCatalogFallback from '@/pages/admin/LegacyCatalogFallback';

const STOCK_OPTIONS = [
  { value: 'in_stock', label: 'In stock' },
  { value: 'low_stock', label: 'Low stock' },
  { value: 'out_of_stock', label: 'Out of stock' },
];

const STOCK_BADGE = {
  in_stock: ['In stock', 'success'],
  low_stock: ['Low stock', 'warning'],
  out_of_stock: ['Out of stock', 'danger'],
};

function emptyModel() {
  return {
    id: '', name: '', basePrice: '', stockStatus: 'in_stock', compatibleBatteryIds: [], imageUrl: '',
    specs: { topSpeed: '', batteryCapacity: '', description: '', isBudget: false, isPremium: false },
  };
}

function emptyBattery() {
  return {
    id: '', name: '', price: '', stockStatus: 'in_stock',
    specs: { chemistry: '', capacity: '', voltage: '', ah: '', rangeKm: '', warranty: '' },
  };
}

function formError(kind, value, workspace, editingId) {
  const id = String(value.id || '').trim();
  const items = kind === 'model' ? workspace.models : workspace.batteries;
  const label = kind === 'model' ? 'Model' : 'Battery';
  if (!String(value.name || '').trim()) return `${label} name is required.`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return 'Use a simple URL slug such as city-runner.';
  if (items.some((item) => item.id === id && item.id !== editingId)) return `That ${label.toLowerCase()} slug is already in use.`;
  const price = kind === 'model' ? value.basePrice : value.price;
  if (!Number.isSafeInteger(Number(price)) || Number(price) <= 0) {
    return kind === 'model' ? 'Enter the scooter-only price as a whole number above ₹0.' : 'Enter the battery-only price as a whole number above ₹0.';
  }
  if (!STOCK_SORT_ORDER[value.stockStatus] && value.stockStatus !== 'in_stock') return 'Choose a valid stock status.';
  if (kind === 'model' && value.compatibleBatteryIds.some((batteryId) => !workspace.batteries.some((battery) => battery.id === batteryId))) {
    return 'Remove selected batteries that are no longer in the draft.';
  }
  const optionalFields = kind === 'model'
    ? [value.specs.topSpeed]
    : [value.specs.voltage, value.specs.ah, value.specs.rangeKm];
  if (optionalFields.some((field) => field !== '' && field != null && (!Number.isSafeInteger(Number(field)) || Number(field) < 0 || Number(field) > 100000))) {
    return 'Optional speed, range, voltage, and Ah values must be whole numbers from 0 to 100,000.';
  }
  if (kind === 'model' && !hasValidCatalogModelPhotos(value)) return 'Use up to six photos uploaded for this model.';
  return '';
}

function CatalogEntryForm({ kind, initial, workspace, onSave, onCancel, onDelete, photoBusy, onPhotoBusy }) {
  const editing = Boolean(initial?.id);
  const [value, setValue] = useState(() => structuredClone(initial || (kind === 'model' ? emptyModel() : emptyBattery())));
  const [slugEdited, setSlugEdited] = useState(editing);
  const [error, setError] = useState('');
  const isModel = kind === 'model';
  const slugLocked = editing || (isModel && value.imageUrls?.length > 0);
  const photosAllowed = isModelPhotoSlug(value.id) && !workspace.models.some((item) => item.id === value.id && item.id !== initial?.id);
  const update = (key, next) => setValue((current) => ({ ...current, [key]: next }));
  const updateSpec = (key, next) => setValue((current) => ({ ...current, specs: { ...current.specs, [key]: next } }));

  const submit = (event) => {
    event.preventDefault();
    if (photoBusy) return;
    const nextId = editing ? value.id : (value.id || slugifyCatalogName(value.name));
    const next = { ...value, id: nextId };
    const validationError = formError(kind, next, workspace, initial?.id);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    onSave(next);
  };

  return (
    <form className="space-y-4" onSubmit={submit} aria-busy={photoBusy}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={isModel ? 'Model name' : 'Battery name'} required>
          <Input autoComplete="off" value={value.name} onChange={(e) => {
            const name = e.target.value;
            setValue((current) => ({ ...current, name, ...(!slugLocked && !slugEdited && !photoBusy ? { id: slugifyCatalogName(name) } : {}) }));
          }} placeholder={isModel ? 'City Runner' : '48V 24Ah Lead Acid'} />
        </Field>
        <Field label="Stable URL slug" required hint={editing ? 'Locked after creation so public links stay stable.' : slugLocked ? 'Remove the uploaded photos before changing this slug.' : 'Generated from the name; adjust it now if it should preserve an existing public URL.'}>
          <Input value={value.id || ''} disabled={slugLocked || photoBusy} onChange={(e) => {
            setSlugEdited(true);
            update('id', slugifyCatalogName(e.target.value));
          }} placeholder="city-runner" />
        </Field>
        <Field label={isModel ? 'Scooter-only price (₹)' : 'Battery-only price (₹)'} required hint={isModel ? 'Without any battery. A selected battery is added once on public pages.' : 'Entered once and used only on models where you select this battery.'}>
          <Input type="number" min="1" step="1" inputMode="numeric" value={isModel ? value.basePrice : value.price} onChange={(e) => update(isModel ? 'basePrice' : 'price', e.target.value)} placeholder="Enter price" />
        </Field>
        <Field label="Availability" required>
          <Select value={value.stockStatus} onChange={(e) => update('stockStatus', e.target.value)}>
            {STOCK_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        </Field>
      </div>

      {isModel ? (
        <>
          <CatalogModelPhotoPicker model={value} slugReady={photosAllowed} onChange={(urls) => update('imageUrls', urls)} onUploadingChange={onPhotoBusy} />
          <Field label="Compatible batteries" hint="Selected In stock and Low stock batteries are offered to buyers. Out of stock batteries stay unavailable. Nothing is auto-added.">
            {workspace.batteries.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {workspace.batteries.map((battery) => (
                  <label key={battery.id} className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-line bg-white px-3 py-3 text-sm">
                    <input className="mt-0.5 h-4 w-4 accent-brand-600" type="checkbox" checked={value.compatibleBatteryIds.includes(battery.id)} onChange={(e) => {
                      const selected = new Set(value.compatibleBatteryIds);
                      if (e.target.checked) selected.add(battery.id); else selected.delete(battery.id);
                      update('compatibleBatteryIds', [...selected]);
                    }} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-heading">{battery.name}</span>
                    <span className="block text-xs text-muted">{formatINR(Number(battery.price) || 0)} · {STOCK_BADGE[battery.stockStatus]?.[0]}{battery.stockStatus === 'low_stock' ? ' · still selectable' : ''}</span>
                    </span>
                  </label>
                ))}
              </div>
            ) : <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Add batteries in the Batteries tab, then select compatibility here.</p>}
          </Field>
          <div className="rounded-2xl bg-surface-alt p-4">
            <h3 className="text-sm font-bold text-heading">Public bundle preview</h3>
            {value.compatibleBatteryIds.length ? (
              <ul className="mt-2 space-y-1.5 text-sm">
                {workspace.batteries.filter((battery) => value.compatibleBatteryIds.includes(battery.id)).map((battery) => (
                  <li key={battery.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>{Number(value.basePrice) > 0 ? formatINR(Number(value.basePrice)) : 'Scooter price not entered'} + {formatINR(Number(battery.price) || 0)} · {battery.name}</span>
                    <strong className="text-brand-800">{!isBatteryAvailable(battery) ? 'Ask price · pack not in stock' : calculateBundlePrice(value, battery) == null ? 'Enter scooter price' : formatINR(calculateBundlePrice(value, battery))}</strong>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-muted">No battery selected. Public price will say Ask price until a compatible battery is selected and available.</p>}
          </div>
          <details className="rounded-xl border border-line px-3 py-2">
            <summary className="cursor-pointer text-sm font-semibold text-heading">Optional details</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Top speed (km/h)"><Input type="number" min="0" value={value.specs.topSpeed} onChange={(e) => updateSpec('topSpeed', e.target.value)} /></Field>
              <Field label="Battery capacity note"><Input value={value.specs.batteryCapacity} onChange={(e) => updateSpec('batteryCapacity', e.target.value)} placeholder="Shown when useful" /></Field>
              <Field label="Shopper categories" hint="Choose the public model group(s) and existing bulk-offer targets for this model.">
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { key: 'isBudget', label: 'Budget' },
                    { key: 'isPremium', label: 'Premium' },
                  ].map((category) => (
                    <label key={category.key} className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-medium text-body">
                      <input type="checkbox" checked={value.specs[category.key] === true} onChange={(event) => updateSpec(category.key, event.target.checked)} className="h-4 w-4 accent-brand-600" />
                      {category.label}
                    </label>
                  ))}
                </div>
              </Field>
              <Field label="Short description" className="sm:col-span-2"><Textarea rows={3} value={value.specs.description} onChange={(e) => updateSpec('description', e.target.value)} /></Field>
            </div>
          </details>
        </>
      ) : (
        <details className="rounded-xl border border-line px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold text-heading">Optional battery specifications</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Chemistry"><Input value={value.specs.chemistry} onChange={(e) => updateSpec('chemistry', e.target.value)} placeholder="Lead acid / Lithium" /></Field>
            <Field label="Capacity"><Input value={value.specs.capacity} onChange={(e) => updateSpec('capacity', e.target.value)} placeholder="48V / 24Ah" /></Field>
            <Field label="Voltage (V)"><Input type="number" min="0" value={value.specs.voltage} onChange={(e) => updateSpec('voltage', e.target.value)} /></Field>
            <Field label="Ah"><Input type="number" min="0" value={value.specs.ah} onChange={(e) => updateSpec('ah', e.target.value)} /></Field>
            <Field label="Range (km)"><Input type="number" min="0" value={value.specs.rangeKm} onChange={(e) => updateSpec('rangeKm', e.target.value)} /></Field>
            <Field label="Warranty note"><Input value={value.specs.warranty} onChange={(e) => updateSpec('warranty', e.target.value)} /></Field>
          </div>
        </details>
      )}

      {error ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between">
        <div>{editing && onDelete ? <Button type="button" variant="danger" icon={Trash2} disabled={photoBusy} onClick={() => onDelete(value)}>Remove from draft</Button> : null}</div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={photoBusy}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={photoBusy}>{editing ? 'Update draft item' : `Add ${isModel ? 'model' : 'battery'} to draft`}</Button>
        </div>
      </div>
    </form>
  );
}

function pricePreview(model, workspace) {
  const batteries = workspace.batteries.filter((battery) => model.compatibleBatteryIds.includes(battery.id));
  const available = batteries.filter(isBatteryAvailable);
  if (!available.length) return null;
  const totals = available.map((battery) => calculateBundlePrice(model, battery)).filter(Number.isFinite);
  return totals.length ? Math.min(...totals) : null;
}

export default function Inventory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'batteries' ? 'batteries' : 'models';
  const [workspace, setWorkspace] = useState({ models: [], batteries: [] });
  const [savedWorkspace, setSavedWorkspace] = useState({ models: [], batteries: [] });
  const [revision, setRevision] = useState(null);
  const [activePublication, setActivePublication] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const [error, setError] = useState('');
  const [legacyFallback, setLegacyFallback] = useState(false);
  const [success, setSuccess] = useState('');
  const [entry, setEntry] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoBusyRef = useRef(false);
  const setUploadBusy = useCallback((busy) => {
    photoBusyRef.current = busy;
    setPhotoBusy(busy);
  }, []);
  const closeEntry = useCallback(() => {
    if (!photoBusyRef.current) setEntry(null);
  }, []);
  const [removeEntry, setRemoveEntry] = useState(null);
  const [showPublish, setShowPublish] = useState(false);
  const [publishAck, setPublishAck] = useState(false);
  const [showRollback, setShowRollback] = useState(false);

  const dirty = useMemo(() => JSON.stringify(workspace) !== JSON.stringify(savedWorkspace), [workspace, savedWorkspace]);
  const publishValidation = useMemo(() => validateCatalogDraft(workspace, { forPublish: true }), [workspace]);

  const loadPublicationState = useCallback(async () => {
    const [publication, publications] = await Promise.all([
      catalogWorkspaceService.loadActivePublication(),
      catalogWorkspaceService.loadPublicationHistory(),
    ]);
    setActivePublication(publication);
    setHistory(publications);
    return publication;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setLegacyFallback(false);
    try {
      const [draft] = await Promise.all([
        catalogWorkspaceService.loadDraft(),
        loadPublicationState(),
      ]);
      const catalog = normalizeCatalogWorkspace(draft.payload);
      setRevision(draft.revision);
      setWorkspace(catalog);
      setSavedWorkspace(catalog);
    } catch (err) {
      if (isMissingCatalogPublicationTableError(err)) {
        setLegacyFallback(true);
        setError('');
      } else setError(err?.code === '42501'
          ? 'Your signed-in account is not authorized for catalog Admin access. Ask an existing Admin to check the admin allowlist.'
          : err?.message || 'The private catalog could not be loaded. No local-only changes were saved.');
    } finally {
      setLoading(false);
    }
  }, [loadPublicationState]);

  useEffect(() => { load(); }, [load]);

  const saveDraft = async () => {
    if (saving || entry || photoBusyRef.current || revision == null) return;
    const checked = validateCatalogDraft(workspace);
    if (!checked.ok) { setError(checked.message); return; }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const saved = await catalogWorkspaceService.saveDraft(revision, checked.catalog);
      setRevision(saved.revision);
      setWorkspace(saved.payload);
      setSavedWorkspace(saved.payload);
      setSuccess('Draft saved privately. The public catalog is unchanged.');
    } catch (err) {
      setError(err?.code === '40001'
        ? 'Another Admin changed this draft. Your unsaved edits are still on this screen; reload the latest draft before saving again.'
        : err?.message || 'Draft save failed. Your current changes remain unsaved.');
    } finally {
      setSaving(false);
    }
  };

  const saveEntry = (kind, value) => {
    if (saving) return;
    if (photoBusyRef.current) return;
    const key = kind === 'model' ? 'models' : 'batteries';
    const normalized = normalizeCatalogWorkspace({ ...workspace, [key]: [...workspace[key].filter((item) => item.id !== entry.initial?.id), value] });
    setWorkspace(normalized);
    setEntry(null);
    setError('');
    setSuccess('Unsaved draft changes. Select Save draft to store them privately.');
  };

  const confirmRemove = () => {
    if (saving || !removeEntry) return;
    const { kind, item } = removeEntry;
    if (kind === 'model') {
      setWorkspace((current) => ({ ...current, models: current.models.filter((model) => model.id !== item.id) }));
    } else {
      setWorkspace((current) => ({
        ...current,
        batteries: current.batteries.filter((battery) => battery.id !== item.id),
        models: current.models.map((model) => ({
          ...model,
          compatibleBatteryIds: model.compatibleBatteryIds.filter((id) => id !== item.id),
        })),
      }));
    }
    setRemoveEntry(null);
    setEntry(null);
    setSuccess('Unsaved draft changes. The existing public catalog and legacy records were not changed.');
  };

  const publish = async () => {
    if (publishing || entry || photoBusyRef.current || dirty || revision == null || !publishAck || !publishValidation.ok) return;
    setPublishing(true);
    setError('');
    setSuccess('');
    try {
      const publication = await catalogWorkspaceService.publishDraft(revision, activePublication?.id || null);
      setActivePublication(publication);
      setShowPublish(false);
      setPublishAck(false);
      setSuccess(`Catalog version ${publication.version} is now the active public catalog. The previous source remains available for rollback.`);
      const publications = await catalogWorkspaceService.loadPublicationHistory();
      setHistory(publications);
    } catch (err) {
      setError(err?.code === '40001'
        ? 'The draft or public catalog changed in another session. Reload and review both versions before publishing.'
        : err?.message || 'Catalog publish failed. The previous public catalog remains active.');
    } finally {
      setPublishing(false);
    }
  };

  const rollback = async () => {
    if (rollingBack || !activePublication) return;
    const expectedActiveId = activePublication.id;
    const previousPublicationId = activePublication.parent_publication_id || null;
    setRollingBack(true);
    setError('');
    setSuccess('');
    try {
      await catalogWorkspaceService.rollback(expectedActiveId, previousPublicationId);
      setShowRollback(false);
      setSuccess(previousPublicationId
        ? 'Previous public catalog restored. The newer snapshot remains in history.'
        : 'Legacy public catalog restored. New catalog snapshots remain saved privately.');
      try {
        await loadPublicationState();
      } catch {
        setError('Rollback was confirmed, but publication history could not refresh. Your private draft and unsaved edits remain on this screen. Reload publication history before another publish or rollback.');
      }
    } catch (err) {
      setError(err?.code === '40001'
        ? 'The active catalog changed in another session. Reload publication history before rolling back.'
        : err?.message || 'Rollback failed. The currently active catalog remains unchanged.');
    } finally {
      setRollingBack(false);
    }
  };

  const sortedModels = useMemo(() => [...workspace.models].sort((a, b) =>
    (STOCK_SORT_ORDER[a.stockStatus] ?? 2) - (STOCK_SORT_ORDER[b.stockStatus] ?? 2)
      || (pricePreview(a, workspace) ?? Number.MAX_SAFE_INTEGER) - (pricePreview(b, workspace) ?? Number.MAX_SAFE_INTEGER)
      || a.name.localeCompare(b.name)), [workspace]);
  const search = searchParams.get('q') || '';
  const visibleModels = sortedModels.filter((model) => `${model.name} ${model.id}`.toLowerCase().includes(search.toLowerCase()));
  const visibleBatteries = workspace.batteries.filter((battery) => `${battery.name} ${battery.id}`.toLowerCase().includes(search.toLowerCase()));
  const activeCount = activePublication ? publishedCatalogToScooters(activePublication.payload).length : 0;
  const latestPublished = history[0] || null;

  if (legacyFallback) return <LegacyCatalogFallback tab={activeTab} />;

  return (
    <>
      <AdminSEO title="Inventory · Models and Batteries" />
      <AdminHeader
        title="Inventory"
        subtitle="A private, empty-by-default catalog draft. Existing public inventory stays live until an Admin explicitly publishes a reviewed catalog."
        action={<div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" variant="secondary" icon={RefreshCw} onClick={() => { if (!dirty || window.confirm('Discard the unsaved catalog edits on this screen and reload the latest private draft?')) load(); }} disabled={loading || saving || publishing || Boolean(entry)}>Reload</Button>
          <Button type="button" variant="primary" onClick={saveDraft} disabled={loading || saving || Boolean(entry) || !dirty || revision == null}>{saving ? 'Saving…' : dirty ? 'Save draft' : 'Draft saved'}</Button>
        </div>}
      />

      <div className="mb-4 rounded-2xl border border-[#dfe6d6] bg-[#f6f8f2] p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-heading">Current public catalog</p>
            <p className="mt-1 text-sm text-body">{activePublication ? `New catalog · version ${activePublication.version} · ${activeCount} published models` : 'Legacy catalog remains live. Your new draft starts empty and has not changed public availability.'}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={activePublication ? 'success' : 'brand'}>{activePublication ? 'New catalog active' : 'Legacy public catalog'}</Badge>
            {activePublication ? <Button type="button" variant="secondary" size="sm" onClick={() => setShowRollback(true)}>Rollback</Button> : null}
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-2 border-t border-[#dfe6d6] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted">Private draft revision {revision ?? '—'} · {dirty ? 'Unsaved edits' : 'Saved'} · Publish is a separate owner action.</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => { setError(''); setShowPublish(true); }} disabled={loading || Boolean(entry) || dirty || !publishValidation.ok || revision == null}>
            Review & publish catalog
          </Button>
        </div>
      </div>

      {activeTab === 'models' && !loading && revision != null && !activePublication && (
        <LegacyLiveModelPhotos checkStillLive={async () => !await catalogWorkspaceService.loadActivePublication()} />
      )}

      <div role="tablist" aria-label="Inventory sections" className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-surface-alt p-1.5 sm:mb-5 sm:max-w-md">
        {[
          { id: 'models', label: 'Models', icon: Bike, count: workspace.models.length },
          { id: 'batteries', label: 'Batteries', icon: BatteryCharging, count: workspace.batteries.length },
        ].map((tab) => (
          <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} onClick={() => setSearchParams(tab.id === 'models' ? {} : { tab: tab.id })}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition ${activeTab === tab.id ? 'bg-white text-ink shadow-sm ring-1 ring-black/5' : 'text-muted hover:bg-white/70'}`}>
            <tab.icon className="h-4 w-4" /> {tab.label} <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs">{tab.count}</span>
          </button>
        ))}
      </div>

      {error ? <div role="alert" className="mb-4 flex gap-2 rounded-xl bg-red-50 px-3 py-3 text-sm text-red-800"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</div> : null}
      {success ? <p role="status" className="mb-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">{success}</p> : null}

      {loading ? <div className="space-y-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-24 rounded-2xl" />)}</div> : revision == null ? (
        <EmptyState icon={CircleAlert} title="Private catalog not ready" description={error || 'No draft data is displayed or stored locally. Apply the additive workspace migration to create the empty private draft.'} />
      ) : activeTab === 'models' ? (
        <>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input value={search} onChange={(e) => setSearchParams({ ...(activeTab === 'batteries' ? { tab: activeTab } : {}), ...(e.target.value ? { q: e.target.value } : {}) })} placeholder="Search models…" aria-label="Search models" className="sm:max-w-sm" />
            <Button type="button" variant="primary" icon={Plus} onClick={() => setEntry({ kind: 'model', initial: emptyModel() })} className="w-full sm:w-auto" disabled={saving}>Add Model</Button>
          </div>
          {visibleModels.length ? <div className="space-y-3">
            {visibleModels.map((model) => {
              const price = pricePreview(model, workspace);
              return <article key={model.id} className="grid gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center sm:p-4">
                <ScooterImage src={catalogModelPhotoUrls(model)[0]} alt={model.name} name={model.name} fit="contain" className="h-16 w-20 rounded-xl bg-surface-alt object-contain sm:h-16 sm:w-20" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-heading">{model.name}</h2><Badge tone={STOCK_BADGE[model.stockStatus]?.[1]}>{STOCK_BADGE[model.stockStatus]?.[0]}</Badge></div>
                  <p className="mt-1 break-words text-xs text-muted">{model.id} · Scooter {formatINR(Number(model.basePrice))} · {model.compatibleBatteryIds.length} selected batteries</p>
                  <p className="mt-1 text-sm font-semibold text-brand-800">{price == null ? 'Ask price · no selected battery currently available' : `From ${formatINR(price)}`}</p>
                </div>
                <Button type="button" variant="secondary" icon={Pencil} onClick={() => setEntry({ kind: 'model', initial: model })} className="w-full sm:w-auto" disabled={saving}>Edit</Button>
              </article>;
            })}
          </div> : <EmptyState icon={Bike} title={search ? 'No models match' : 'No models yet'} description={search ? 'Try another name or slug.' : 'This new workspace is intentionally empty. Add only the models and scooter-only prices the owner approves.'} action={search ? <Button type="button" variant="secondary" onClick={() => setSearchParams({})}>Clear search</Button> : <Button type="button" variant="primary" icon={Plus} onClick={() => setEntry({ kind: 'model', initial: emptyModel() })} disabled={saving}>Add Model</Button>} />}
        </>
      ) : (
        <>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input value={search} onChange={(e) => setSearchParams({ tab: 'batteries', ...(e.target.value ? { q: e.target.value } : {}) })} placeholder="Search batteries…" aria-label="Search batteries" className="sm:max-w-sm" />
            <Button type="button" variant="primary" icon={Plus} onClick={() => setEntry({ kind: 'battery', initial: emptyBattery() })} className="w-full sm:w-auto" disabled={saving}>Add Battery</Button>
          </div>
          {visibleBatteries.length ? <div className="space-y-3">
            {visibleBatteries.map((battery) => {
              const affected = workspace.models.filter((model) => model.compatibleBatteryIds.includes(battery.id));
              return <article key={battery.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><BatteryCharging className="h-4 w-4 text-brand-700" /><h2 className="font-bold text-heading">{battery.name}</h2><Badge tone={STOCK_BADGE[battery.stockStatus]?.[1]}>{STOCK_BADGE[battery.stockStatus]?.[0]}</Badge></div><p className="mt-1 break-words text-xs text-muted">{battery.id} · {(battery.specs.capacity || battery.specs.chemistry) ? `${battery.specs.capacity || battery.specs.chemistry} · ` : ''}{affected.length} compatible models selected</p><p className="mt-1 text-sm font-bold text-brand-800">Battery-only {formatINR(Number(battery.price))}</p></div>
                <Button type="button" variant="secondary" icon={Pencil} onClick={() => setEntry({ kind: 'battery', initial: battery })} className="w-full sm:w-auto" disabled={saving}>Edit</Button>
              </article>;
            })}
          </div> : <EmptyState icon={BatteryCharging} title={search ? 'No batteries match' : 'No batteries yet'} description={search ? 'Try another name or slug.' : 'Batteries are entered once at their battery-only price. They apply only to models where you select compatibility.'} action={search ? <Button type="button" variant="secondary" onClick={() => setSearchParams({ tab: 'batteries' })}>Clear search</Button> : <Button type="button" variant="primary" icon={Plus} onClick={() => setEntry({ kind: 'battery', initial: emptyBattery() })} disabled={saving}>Add Battery</Button>} />}
        </>
      )}

      {revision != null && !loading && (workspace.models.length === 0 || workspace.batteries.length === 0) ? <p className="mt-5 rounded-xl bg-amber-50 px-3 py-3 text-xs leading-relaxed text-amber-900">Publishing stays disabled until the draft has at least one complete model and battery. Nothing from the legacy catalog is imported automatically.</p> : null}
      {latestPublished?.id ? <p className="mt-4 text-xs text-muted">Latest publication: version {latestPublished.version} · {new Date(latestPublished.created_at).toLocaleString()}</p> : null}

      <Modal open={Boolean(entry)} onClose={photoBusy ? undefined : closeEntry} title={entry?.kind === 'model' ? (entry.initial?.id ? `Edit ${entry.initial.name}` : 'Add model') : (entry?.initial?.id ? `Edit ${entry.initial.name}` : 'Add battery')} size="xl">
        {entry ? <CatalogEntryForm key={`${entry.kind}-${entry.initial?.id || 'new'}`} kind={entry.kind} initial={entry.initial} workspace={workspace} onSave={(value) => saveEntry(entry.kind, value)} onCancel={closeEntry} photoBusy={photoBusy} onPhotoBusy={setUploadBusy} onDelete={(item) => { setEntry(null); setRemoveEntry({ kind: entry.kind, item }); }} /> : null}
      </Modal>

      <Modal open={Boolean(removeEntry)} onClose={() => setRemoveEntry(null)} title="Remove from private draft?" size="sm">
        <div className="space-y-4"><p className="text-sm leading-relaxed text-body">Remove <strong>{removeEntry?.item.name}</strong> from this unsaved draft? This does not delete any legacy inventory, published snapshot, or stored media. Battery compatibility selections in this draft will also be cleared.</p><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={() => setRemoveEntry(null)}>Cancel</Button><Button type="button" variant="danger" onClick={confirmRemove}>Remove from draft</Button></div></div>
      </Modal>

      <Modal open={showPublish} onClose={() => { setShowPublish(false); setPublishAck(false); }} title="Review new public catalog" size="lg">
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-body">Publishing switches public model and battery pricing to this saved snapshot. The current public source is <strong>{activePublication ? `new catalog version ${activePublication.version}` : 'the existing legacy catalog'}</strong>. No changes go live until an Admin confirms below.</p>
          <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-surface-alt p-3"><span className="block text-xs text-muted">Models</span><strong>{workspace.models.length}</strong></div><div className="rounded-xl bg-surface-alt p-3"><span className="block text-xs text-muted">Batteries</span><strong>{workspace.batteries.length}</strong></div><div className="rounded-xl bg-surface-alt p-3"><span className="block text-xs text-muted">Draft revision</span><strong>{revision}</strong></div></div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-body"><li>Every model has a whole-number scooter-only price.</li><li>Every battery has a whole-number battery-only price and stock state.</li><li>Public bundles add one selected in-stock battery to the model price once.</li><li>Unselected and batteries not marked In stock will not be offered; models with none available show Ask price.</li><li>The current legacy catalog remains intact and can be restored through Rollback.</li></ul>
          {!publishValidation.ok ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{publishValidation.message}</p> : null}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm text-body"><input className="mt-1 h-4 w-4 accent-brand-600" type="checkbox" checked={publishAck} onChange={(e) => setPublishAck(e.target.checked)} /><span>I reviewed the models, all prices, compatible batteries, and stock states. I understand this immediately changes the public catalog.</span></label>
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-3 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={() => setShowPublish(false)}>Keep public catalog unchanged</Button><Button type="button" variant="primary" onClick={publish} disabled={!publishAck || publishing || dirty || !publishValidation.ok}>{publishing ? 'Publishing…' : 'Publish reviewed catalog'}</Button></div>
        </div>
      </Modal>

      <Modal open={showRollback} onClose={() => setShowRollback(false)} title={activePublication?.parent_publication_id ? 'Restore previous catalog?' : 'Restore legacy catalog?'} size="md">
        <div className="space-y-4"><p className="text-sm leading-relaxed text-body">{activePublication?.parent_publication_id ? 'This changes the active catalog pointer to the immediately previous immutable snapshot. The current version remains in history.' : 'This returns public pages to the existing legacy catalog. The new catalog snapshot stays stored and can be published again later.'}</p><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={() => setShowRollback(false)}>Cancel</Button><Button type="button" variant="primary" onClick={rollback} disabled={rollingBack}>{rollingBack ? 'Restoring…' : 'Confirm rollback'}</Button></div></div>
      </Modal>
    </>
  );
}
