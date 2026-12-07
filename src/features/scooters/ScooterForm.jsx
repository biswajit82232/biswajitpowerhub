import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Field, Input, Textarea, Select, Label } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { AdminToggle } from '@/components/admin/AdminToggle';
import { formatINR, slugify } from '@/lib/utils';
import { DEFAULT_REAL_RANGE_FACTOR } from '@/lib/rangeDefaults';
import { normalizeVariantFields, validatePack } from '@/lib/batteryPack';
import { getComponentTotals, normalizeComponentPricing } from '@/lib/componentPricing';
import {
  getUniversalBatteryPacks,
  resolveVariantsFromCatalog,
} from '@/lib/universalBatteryPacks';
import { ScooterImageUpload } from './ScooterImageUpload';
import { BatteryPackEditor } from './BatteryPackEditor';
import { ScooterPackSupport } from './ScooterPackSupport';

const HUES = ['blue', 'teal', 'sky', 'green', 'indigo', 'cyan'];
const STOCKS = [
  { v: 'in_stock', l: 'In Stock' },
  { v: 'low_stock', l: 'Few Left' },
  { v: 'out_of_stock', l: 'Out of Stock' },
];

const EMPTY = {
  id: '', name: '', brand: 'PowerHub', tagline: '', price: 0, hue: 'blue',
  batteryType: '', batteryCapacity: '', range: 0, realRangeFactor: DEFAULT_REAL_RANGE_FACTOR, topSpeed: 25,
  chargingTime: '', warranty: '', motor: '', weight: '', loadCapacity: '',
  colors: [], noLicence: true, noRegistration: true, isBudget: false, isPremium: false,
  stock: 'in_stock', featured: false,
  description: '', features: [], benefits: [], images: [], variants: [],
};

function listToText(arr) {
  return (arr || []).join('\n');
}
function textToList(text) {
  return text.split('\n').map((s) => s.trim()).filter(Boolean);
}

function FormSection({ title, hint, children, action }) {
  return (
    <section className="space-y-3 rounded-2xl bg-surface-alt/60 p-3 ring-1 ring-line sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-heading">{title}</h3>
          {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ScooterForm({ initial, onSubmit, onCancel, onRequestDelete, saving, packConfig, onPackConfigChange, componentPricing = {} }) {
  const catalog = getUniversalBatteryPacks();
  const useCatalog = catalog.length > 0;
  const [form, setForm] = useState(() => {
    const merged = { ...EMPTY, ...initial };
    return {
      ...merged,
      variants: (merged.variants || []).map((v) => normalizeVariantFields(v)),
    };
  });
  const [localPackConfig, setLocalPackConfig] = useState(
    () => packConfig || { mode: 'inherit', packIds: [], overrides: {} },
  );
  const [componentEnabled, setComponentEnabled] = useState(() => Boolean(initial?.id && componentPricing?.models?.[initial.id]?.mode === 'components'));
  const [componentBasePrice, setComponentBasePrice] = useState(() => componentPricing?.models?.[initial?.id]?.basePrice ?? '');
  const [componentModeDirty, setComponentModeDirty] = useState(false);
  const [componentBaseDirty, setComponentBaseDirty] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [formError, setFormError] = useState('');
  const set = (k, v) => { setDirty(true); setForm((f) => ({ ...f, [k]: v })); };

  useEffect(() => {
    if (!componentModeDirty) {
      const optedIn = Boolean(initial?.id && componentPricing?.models?.[initial.id]?.mode === 'components');
      setComponentEnabled(optedIn);
    }
    if (!componentBaseDirty) setComponentBasePrice(componentPricing?.models?.[initial?.id]?.basePrice ?? '');
  }, [componentPricing, initial?.id, componentModeDirty, componentBaseDirty]);

  const scooterId = form.id || slugify(form.name) || initial?.id || 'new';
  const resolvedCatalogVariants = useCatalog
    ? resolveVariantsFromCatalog(
      { ...form, id: scooterId },
      catalog,
      { [scooterId]: localPackConfig },
    )
    : null;
  const activeVariants = useCatalog
    ? (resolvedCatalogVariants || [])
    : (form.variants || []);
  const hasBatteryPacks = activeVariants.length > 0;
  const componentPricingDraft = normalizeComponentPricing({
    ...componentPricing,
    models: {
      ...(componentPricing?.models || {}),
      [scooterId]: componentEnabled
        ? { mode: 'components', basePrice: componentBasePrice }
        : undefined,
    },
  });
  if (!componentEnabled) delete componentPricingDraft.models[scooterId];
  const componentWasEnabled = Boolean(initial?.id && componentPricing?.models?.[initial.id]?.mode === 'components');
  const rollingBackComponents = componentWasEnabled && !componentEnabled;
  const componentTotals = componentEnabled
    ? getComponentTotals({
      modelId: scooterId,
      packs: catalog,
      scooterConfig: { [scooterId]: localPackConfig },
      pricing: componentPricingDraft,
    })
    : null;
  const previewVariants = componentEnabled ? componentTotals?.variants || [] : activeVariants;

  const updatePackConfig = (next) => {
    setDirty(true);
    setLocalPackConfig(next);
    onPackConfigChange?.(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    let variants = [];
    if (useCatalog && !componentEnabled && !rollingBackComponents) {
      variants = resolveVariantsFromCatalog(
        { ...form, id: scooterId },
        catalog,
        { [scooterId]: localPackConfig },
      ) || [];
      if (!variants.length) {
        setFormError('Select at least one battery pack for this scooter, or add packs in Battery packs.');
        return;
      }
      if (variants.some((v) => !Number.isFinite(Number(v.price)) || Number(v.price) <= 0)) {
        setFormError('Each selected pack needs a price above 0 (set default on Battery packs, or override here).');
        return;
      }
    } else if (!useCatalog && !componentEnabled && !rollingBackComponents) {
      if (hasBatteryPacks) {
        const invalid = (form.variants || []).findIndex((v) => !validatePack(v).ok);
        if (invalid >= 0) {
          setFormError(
            `Battery pack ${invalid + 1} needs a name, price above 0, and capacity (V + Ah).`,
          );
          return;
        }
      }
      const usedIds = new Set();
      variants = (form.variants || []).map((v, i) => {
        const normalized = normalizeVariantFields(v);
        const rest = { ...normalized };
        delete rest.voltage;
        delete rest.ah;
        delete rest.chemistryId;
        delete rest.rangeEstimated;
        let id = String(rest.id || slugify(rest.name || `variant-${i + 1}`)).trim();
        if (!id || usedIds.has(id)) {
          id = `${slugify(rest.name || 'pack') || 'pack'}-${i + 1}`;
        }
        usedIds.add(id);
        return {
          ...rest,
          id,
          price: Number(rest.price),
          range: Number(rest.range) || 0,
          batteryCapacity: normalized.batteryCapacity,
        };
      });
      if (variants.length && variants.some((v) => !Number.isFinite(v.price) || v.price <= 0)) {
        setFormError('Each battery pack needs a valid price above 0.');
        return;
      }
    }

    const variantPrices = componentEnabled
      ? (componentTotals?.variants || []).map((variant) => variant.price)
      : variants.map((v) => v.price);
    let price = Number(form.price);
    if (componentEnabled) {
      if (!componentTotals?.complete || !componentTotals.variants.length) {
        setFormError('Enter a base price and a battery-only price for every compatible enabled pack before opting this model in.');
        return;
      }
      price = initial?.id ? Number(initial.legacyPrice ?? initial.price) : Math.min(...variantPrices);
    } else if (rollingBackComponents) {
      price = Number(initial.legacyPrice ?? initial.price);
    } else if (variants.length) {
      price = Math.min(...variantPrices);
    } else if (!Number.isFinite(price) || price <= 0) {
      price = NaN;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError(
        hasBatteryPacks
          ? 'Each battery pack needs a valid price.'
          : 'Enter a valid price, or add battery packs with prices.',
      );
      return;
    }
    const cheapest = componentEnabled
      ? (componentTotals?.variants || []).reduce((a, b) => (a.price <= b.price ? a : b), null)
      : (variants.length
        ? variants.reduce((a, b) => (a.price <= b.price ? a : b))
        : null);
    const nextComponentPricing = normalizeComponentPricing({
      ...componentPricing,
      models: {
        ...(componentPricing?.models || {}),
        [form.id || slugify(form.name)]: componentEnabled
          ? { mode: 'components', basePrice: Number(componentBasePrice) }
          : undefined,
      },
    });
    if (!componentEnabled) delete nextComponentPricing.models[form.id || slugify(form.name)];
    const payload = {
      ...form,
      id: form.id || slugify(form.name),
      price,
      preserveLegacyPrice: Boolean((componentEnabled || rollingBackComponents) && initial?.id),
      legacyPrice: initial?.legacyPrice ?? initial?.price ?? null,
      range: cheapest ? Number(cheapest.range) : Number(form.range),
      batteryType: cheapest?.batteryType || form.batteryType,
      batteryCapacity: cheapest?.batteryCapacity || form.batteryCapacity,
      batteryWarranty: cheapest?.batteryWarranty || form.batteryWarranty,
      topSpeed: Number(form.topSpeed),
      realRangeFactor: Number(form.realRangeFactor),
      variants: componentEnabled || rollingBackComponents ? (initial?.variants || []) : variants,
      packConfig: useCatalog ? localPackConfig : undefined,
      componentPricing: nextComponentPricing,
    };
    onSubmit(payload);
  };

  const setVariants = (next) => {
    setDirty(true);
    setForm((f) => {
      const packs = typeof next === 'function' ? next(f.variants || []) : next;
      if ((packs || []).length === 0 && (f.variants || []).length > 0) {
        const last = (f.variants || [])[0];
        return {
          ...f,
          variants: [],
          price: Number(last?.price) || f.price,
          range: Number(last?.range) || f.range,
          batteryType: last?.batteryType || f.batteryType,
          batteryCapacity: last?.batteryCapacity || f.batteryCapacity,
          batteryWarranty: last?.batteryWarranty || f.batteryWarranty,
        };
      }
      return { ...f, variants: packs };
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormSection title="Inventory essentials" hint="Model, stock, primary photo, compatible packs, and the customer bundle price.">
        <Field label="Model name" required>
          <Input value={form.name} onChange={(e) => set('name', e.target.value)} required autoComplete="off" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Stock status">
            <Select value={form.stock} onChange={(e) => set('stock', e.target.value)}>
              {STOCKS.map((stock) => <option key={stock.v} value={stock.v}>{stock.l}</option>)}
            </Select>
          </Field>
          <div>
            <Label>Primary photos</Label>
            <p className="mb-1.5 text-[11px] text-muted">First image is used as the primary listing photo.</p>
            <ScooterImageUpload images={form.images} onChange={(urls) => set('images', urls)} scooterId={form.id} />
          </div>
        </div>
        <div className="rounded-xl border border-line bg-white p-3">
          {useCatalog ? <AdminToggle
            checked={componentEnabled}
            onChange={(checked) => { setDirty(true); setComponentModeDirty(true); setComponentEnabled(checked); }}
            label="Use separate scooter base + shared battery prices"
            hint="Opt-in per model. Existing all-in prices are unchanged until all compatible battery-only prices are verified."
          /> : <p className="text-sm text-muted">Add shared packs in <Link to="/admin/batteries" className="font-semibold underline">Battery packs</Link> before enabling component prices.</p>}
          {componentEnabled ? (
            <div className="mt-3">
              <Field label="Scooter base price without battery (₹)" required hint="Set for this model. Battery-only prices are entered once in Battery packs.">
                <Input type="number" min="1" step="1" value={componentBasePrice} onChange={(e) => { setDirty(true); setComponentBaseDirty(true); setComponentBasePrice(e.target.value); }} required />
              </Field>
            </div>
          ) : <p className="mt-2 text-xs text-muted">Legacy all-in price stays in use. Never enter it as a battery-only price.</p>}
          <div className="mt-3 rounded-xl bg-[#f5f7f1] p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-heading">{componentEnabled ? 'Bundled price preview' : 'Current bundled totals'}</p>
            {previewVariants.length ? <ul className="mt-2 space-y-1.5">
              {previewVariants.map((variant) => {
                const validPrices = previewVariants.map((item) => Number(item.price)).filter((price) => price > 0);
                const isFrom = Number(variant.price) > 0 && Number(variant.price) === Math.min(...validPrices);
                return <li key={variant.id} className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{variant.name}</span><span className="font-semibold">{Number(variant.price) > 0 ? formatINR(variant.price) : 'Unavailable'}{isFrom && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-emerald-800">From</span>}</span></li>;
              })}
            </ul> : <p className="mt-2 text-sm text-muted">Choose compatible battery packs to see totals.</p>}
            {componentEnabled && !componentTotals?.complete && <p className="mt-2 text-xs font-medium text-amber-800">Set a valid battery-only price for every compatible enabled pack. No partial bundle price will publish.</p>}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Compatible battery packs</p>
          {useCatalog ? <ScooterPackSupport scooterId={scooterId} scooterName={form.name} config={localPackConfig} onChange={updatePackConfig} componentPricingEnabled={componentEnabled} /> : <p className="rounded-xl bg-amber-50 px-3 py-3 text-sm text-amber-800">No shared battery catalog yet. Create compatible packs in Battery packs. Legacy model-only options are under Advanced.</p>}
        </div>
      </FormSection>

      <details className="rounded-2xl border border-line bg-white px-3 py-2 sm:px-4">
        <summary className="cursor-pointer list-none py-1 text-sm font-bold text-heading">Advanced · specifications, overrides, tags, and content</summary>
        <div className="mt-3 space-y-4">
      <FormSection title="Basics" hint="Name and how this model appears in the list.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Brand">
            <Input value={form.brand} onChange={(e) => set('brand', e.target.value)} />
          </Field>
        </div>
        <Field label="Tagline">
          <Input value={form.tagline} onChange={(e) => set('tagline', e.target.value)} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Colour theme">
            <Select value={form.hue} onChange={(e) => set('hue', e.target.value)}>
              {HUES.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </Select>
          </Field>
          <Field label="Featured">
            <Select value={form.featured ? 'yes' : 'no'} onChange={(e) => set('featured', e.target.value === 'yes')}>
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </Select>
          </Field>
        </div>
      </FormSection>

      <FormSection
        title="Price & specs"
        hint={
          hasBatteryPacks
            ? 'Price, range & battery come from battery packs below. Listing price = cheapest pack.'
            : 'Used on the website when this model has no battery packs.'
        }
      >
        {!hasBatteryPacks ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Price (₹)" required>
                <Input type="number" value={form.price} onChange={(e) => set('price', e.target.value)} required />
              </Field>
              <Field label="Range (km)">
                <Input type="number" value={form.range} onChange={(e) => set('range', e.target.value)} />
              </Field>
              <Field label="Top speed (km/h)">
                <Input type="number" value={form.topSpeed} onChange={(e) => set('topSpeed', e.target.value)} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Battery type">
                <Input value={form.batteryType} onChange={(e) => set('batteryType', e.target.value)} placeholder="Lithium-ion (LFP)" />
              </Field>
              <Field label="Battery capacity">
                <Input value={form.batteryCapacity} onChange={(e) => set('batteryCapacity', e.target.value)} placeholder="48V / 24Ah" />
              </Field>
            </div>
          </>
        ) : (
          <Field label="Top speed (km/h)">
            <Input type="number" value={form.topSpeed} onChange={(e) => set('topSpeed', e.target.value)} />
          </Field>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Charging time">
            <Input value={form.chargingTime} onChange={(e) => set('chargingTime', e.target.value)} placeholder="4–5 hrs" />
          </Field>
          <Field label="Motor">
            <Input value={form.motor} onChange={(e) => set('motor', e.target.value)} placeholder="250W BLDC Hub Motor" />
          </Field>
          <Field label="Weight">
            <Input value={form.weight} onChange={(e) => set('weight', e.target.value)} placeholder="72 kg" />
          </Field>
          <Field label="Load capacity">
            <Input value={form.loadCapacity} onChange={(e) => set('loadCapacity', e.target.value)} placeholder="150 kg" />
          </Field>
          <Field label="Warranty">
            <Input value={form.warranty} onChange={(e) => set('warranty', e.target.value)} placeholder="3 years / 30,000 km" />
          </Field>
          <Field label="Real-world range factor (0–1)">
            <Input type="number" step="0.01" value={form.realRangeFactor} onChange={(e) => set('realRangeFactor', e.target.value)} />
          </Field>
        </div>
      </FormSection>

      {!useCatalog && <FormSection title="Legacy model-only battery options" hint="These preserve the existing bundled-price format. Shared pricing is available in Battery packs.">
        <BatteryPackEditor packs={form.variants || []} basePrice={form.price} onChange={setVariants} />
      </FormSection>}

      <FormSection
        title="Website tags"
        hint="Budget / Premium / No Licence control which Explore Our Range tabs show this model."
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <AdminToggle
            checked={form.isBudget}
            onChange={(v) => set('isBudget', v)}
            label="Budget"
            hint="Shows under the BUDGET tab"
          />
          <AdminToggle
            checked={form.isPremium}
            onChange={(v) => set('isPremium', v)}
            label="Premium"
            hint="Shows under the PREMIUM tab"
          />
          <AdminToggle
            checked={form.noLicence}
            onChange={(v) => set('noLicence', v)}
            label="No Licence"
            hint="Shows under NO LICENCE + badge on cards"
          />
          <AdminToggle
            checked={form.noRegistration}
            onChange={(v) => set('noRegistration', v)}
            label="No Registration"
            hint="Low-speed / no RTO paperwork"
          />
        </div>
      </FormSection>

      <FormSection title="Content & photos" hint="Description, colours, features, and gallery images.">
        <Field label="Description">
          <Textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Colours" hint="One per line">
            <Textarea rows={3} value={listToText(form.colors)} onChange={(e) => set('colors', textToList(e.target.value))} />
          </Field>
          <Field label="Features" hint="One per line">
            <Textarea rows={4} value={listToText(form.features)} onChange={(e) => set('features', textToList(e.target.value))} />
          </Field>
          <Field label="Benefits" hint="One per line">
            <Textarea rows={4} value={listToText(form.benefits)} onChange={(e) => set('benefits', textToList(e.target.value))} />
          </Field>
        </div>
      </FormSection>
      {initial?.id && <section className="rounded-xl border border-red-200 bg-red-50/60 p-3">
        <h3 className="text-sm font-bold text-red-800">Destructive action</h3>
        <p className="mt-1 text-xs text-red-800">Deleting this model cannot be undone.</p>
        <Button type="button" variant="danger" size="sm" icon={Trash2} onClick={onRequestDelete} className="mt-3">Delete model</Button>
      </section>}
        </div>
      </details>

      {formError && (
        <p className="text-sm text-red-600" role="alert">{formError}</p>
      )}

      <div className="sticky bottom-0 z-10 -mx-1 flex gap-3 border-t border-line bg-surface px-1 pt-3">
        <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={saving} fullWidth>
          {saving ? 'Saving…' : dirty ? 'Save changes' : initial?.id ? 'Save model' : 'Add model'}
        </Button>
      </div>
    </form>
  );
}
