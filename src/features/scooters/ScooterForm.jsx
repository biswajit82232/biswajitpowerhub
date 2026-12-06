import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Field, Input, Textarea, Select, Label } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { AdminToggle } from '@/components/admin/AdminToggle';
import { slugify } from '@/lib/utils';
import { DEFAULT_REAL_RANGE_FACTOR } from '@/lib/rangeDefaults';
import { normalizeVariantFields, validatePack } from '@/lib/batteryPack';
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

export function ScooterForm({ initial, onSubmit, onCancel, saving, packConfig, onPackConfigChange }) {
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
  const [formError, setFormError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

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

  const updatePackConfig = (next) => {
    setLocalPackConfig(next);
    onPackConfigChange?.(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    let variants = [];
    if (useCatalog) {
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
    } else {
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

    const variantPrices = variants.map((v) => v.price);
    let price = Number(form.price);
    if (variants.length) {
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
    const cheapest = variants.length
      ? variants.reduce((a, b) => (a.price <= b.price ? a : b))
      : null;
    const payload = {
      ...form,
      id: form.id || slugify(form.name),
      price,
      range: cheapest ? Number(cheapest.range) : Number(form.range),
      batteryType: cheapest?.batteryType || form.batteryType,
      batteryCapacity: cheapest?.batteryCapacity || form.batteryCapacity,
      batteryWarranty: cheapest?.batteryWarranty || form.batteryWarranty,
      topSpeed: Number(form.topSpeed),
      realRangeFactor: Number(form.realRangeFactor),
      variants,
      packConfig: useCatalog ? localPackConfig : undefined,
    };
    onSubmit(payload);
  };

  const setVariants = (next) => {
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
      <FormSection title="Basics" hint="Name and how this model appears in the list.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" required>
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} required />
          </Field>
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
          <Field label="Stock status">
            <Select value={form.stock} onChange={(e) => set('stock', e.target.value)}>
              {STOCKS.map((s) => (
                <option key={s.v} value={s.v}>{s.l}</option>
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

      <FormSection
        title="Battery options"
        hint={
          useCatalog
            ? 'Universal packs from Battery packs. Toggle support and override price/range for this model.'
            : 'Each pack is a buyable choice on the product page. Prefer universal packs for shared batteries.'
        }
        action={
          <Link to="/admin/batteries" className="text-xs font-semibold text-ink underline-offset-2 hover:underline">
            Manage packs
          </Link>
        }
      >
        {useCatalog ? (
          <ScooterPackSupport
            scooterId={scooterId}
            scooterName={form.name}
            config={localPackConfig}
            onChange={updatePackConfig}
          />
        ) : (
          <>
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
              No universal packs yet —{' '}
              <Link to="/admin/batteries" className="font-semibold underline-offset-2 hover:underline">
                create them once
              </Link>
              {' '}to auto-add across models. Until then you can still add packs only on this scooter.
            </p>
            <BatteryPackEditor
              packs={form.variants || []}
              basePrice={form.price}
              onChange={setVariants}
            />
          </>
        )}
      </FormSection>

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
          <div>
            <Label>Photos</Label>
            <div className="mt-1.5">
              <ScooterImageUpload
                images={form.images}
                onChange={(urls) => set('images', urls)}
                scooterId={form.id}
              />
            </div>
          </div>
          <Field label="Features" hint="One per line">
            <Textarea rows={4} value={listToText(form.features)} onChange={(e) => set('features', textToList(e.target.value))} />
          </Field>
          <Field label="Benefits" hint="One per line">
            <Textarea rows={4} value={listToText(form.benefits)} onChange={(e) => set('benefits', textToList(e.target.value))} />
          </Field>
        </div>
      </FormSection>

      {formError && (
        <p className="text-sm text-red-600" role="alert">{formError}</p>
      )}

      <div className="sticky bottom-0 z-10 -mx-1 flex gap-3 border-t border-line bg-surface px-1 pt-3">
        <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={saving} fullWidth>
          Save Scooter
        </Button>
      </div>
    </form>
  );
}
