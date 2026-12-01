import { useMemo, useState } from 'react';
import { Field, Input, Textarea, Select, Label } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { AdminToggle } from '@/components/admin/AdminToggle';
import { formatINR, slugify } from '@/lib/utils';
import { DEFAULT_REAL_RANGE_FACTOR } from '@/lib/rangeDefaults';
import {
  batteryCapacityLabel,
  buildVariantsFromBatteries,
  formatExtraKm,
  formatExtraPrice,
  initialBatteryEditorState,
  stripCatalogFields,
  suggestAdoption,
} from '@/lib/batteryPricing';
import { ScooterImageUpload } from './ScooterImageUpload';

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

const EMPTY_VARIANT = {
  id: '', name: '', price: 0, batteryType: '', batteryCapacity: '', batteryWarranty: '', range: 0,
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

export function ScooterForm({ initial, onSubmit, onCancel, saving, batteries = [] }) {
  const [form, setForm] = useState(() => ({ ...EMPTY, ...initial }));
  const editorStart = initialBatteryEditorState(initial, batteries);
  const [packMode, setPackMode] = useState(editorStart.mode);
  const [options, setOptions] = useState(editorStart.options);
  const [customPackId, setCustomPackId] = useState(null);
  const [switchNote, setSwitchNote] = useState('');
  const [formError, setFormError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const hasManualPacks = (form.variants || []).length > 0;
  const hasBatteryPacks = packMode === 'catalog' ? options.length > 0 : hasManualPacks;
  const preview = useMemo(
    () => (packMode === 'catalog'
      ? buildVariantsFromBatteries({ ...form, batteryOptions: options }, batteries) || []
      : []),
    [packMode, form, options, batteries],
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (packMode === 'catalog') {
      const price = Number(form.price);
      if (!Number.isFinite(price) || price <= 0) {
        setFormError(
          options.length
            ? 'Enter the starting price. Other batteries are added on top of it.'
            : 'Enter a valid price, or tick batteries from the list.',
        );
        return;
      }
      onSubmit({
        ...form,
        id: form.id || slugify(form.name),
        price,
        range: Number(form.range) || 0,
        topSpeed: Number(form.topSpeed),
        realRangeFactor: Number(form.realRangeFactor),
        batteryOptions: options,
        variants: [],
      });
      return;
    }

    const variants = (form.variants || []).map((v, i) => stripCatalogFields({
      ...v,
      id: v.id || slugify(v.name || `variant-${i + 1}`),
      price: Number(v.price),
      range: Number(v.range),
    }));
    const variantPrices = variants
      .map((v) => v.price)
      .filter((p) => Number.isFinite(p) && p > 0);
    let price = Number(form.price);
    if (variants.length && variantPrices.length) {
      price = Math.min(...variantPrices);
    } else if (!Number.isFinite(price) || price <= 0) {
      price = NaN;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError(
        variants.length
          ? 'Each battery pack needs a valid price.'
          : 'Enter a valid price, or tick batteries from the list.',
      );
      return;
    }
    const cheapest = variants.length
      ? variants.reduce((a, b) => (a.price <= b.price ? a : b))
      : null;
    onSubmit({
      ...form,
      id: form.id || slugify(form.name),
      price,
      range: cheapest ? Number(cheapest.range) : Number(form.range),
      batteryType: cheapest?.batteryType || form.batteryType,
      batteryCapacity: cheapest?.batteryCapacity || form.batteryCapacity,
      topSpeed: Number(form.topSpeed),
      realRangeFactor: Number(form.realRangeFactor),
      batteryOptions: [],
      variants,
    });
  };

  const useBatteryList = () => {
    if (!batteries.length) return;
    const legacy = {
      ...form,
      batteryOptions: [],
      variants: (form.variants || []).map(stripCatalogFields),
    };
    const { scooter, dropped } = suggestAdoption(legacy, batteries);
    set('price', scooter.price);
    set('range', scooter.range);
    setOptions(scooter.batteryOptions || []);
    setPackMode('catalog');
    setCustomPackId(null);
    setSwitchNote(
      dropped.length
        ? `Removed from this model because they are not in the battery list: ${dropped.join(', ')}.`
        : '',
    );
  };

  const typeByHand = () => {
    const packs = preview.length ? preview.map(stripCatalogFields) : (form.variants || []);
    set('variants', packs);
    setOptions([]);
    setPackMode('custom');
    setSwitchNote('');
  };

  const toggleBattery = (id) => {
    setOptions((opts) => (
      opts.some((opt) => opt.id === id)
        ? opts.filter((opt) => opt.id !== id)
        : [...opts, { id }]
    ));
  };

  const setOptionField = (id, key, value) => {
    setOptions((opts) => opts.map((opt) => {
      if (opt.id !== id) return opt;
      const next = { ...opt };
      if (value === '' || value == null) delete next[key];
      else next[key] = value;
      return next;
    }));
  };

  const setVariant = (index, key, value) => {
    setForm((f) => {
      const variants = [...(f.variants || [])];
      variants[index] = { ...variants[index], [key]: value };
      return { ...f, variants };
    });
  };

  const addVariant = () => {
    setForm((f) => {
      const existing = f.variants || [];
      const isFirst = existing.length === 0;
      const seed = isFirst
        ? {
            ...EMPTY_VARIANT,
            name: 'Standard',
            price: f.price || 0,
            batteryType: f.batteryType || '',
            batteryCapacity: f.batteryCapacity || '',
            range: f.range || 0,
          }
        : { ...EMPTY_VARIANT, name: existing.length === 1 ? 'Lithium Pro' : '' };
      return { ...f, variants: [...existing, seed] };
    });
  };

  const removeVariant = (index) => {
    setForm((f) => ({
      ...f,
      variants: (f.variants || []).filter((_, i) => i !== index),
    }));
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
          packMode === 'catalog'
            ? 'Starting price and range are for the cheapest battery. Other packs are calculated from the battery list.'
            : hasBatteryPacks
              ? 'Price, range and battery come from the packs below. The listing price is the cheapest pack.'
              : 'Used on the website when this model has no battery packs.'
        }
      >
        {packMode === 'catalog' || !hasBatteryPacks ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label={packMode === 'catalog' ? 'Starting price (₹)' : 'Price (₹)'} required>
                <Input type="number" value={form.price} onChange={(e) => set('price', e.target.value)} required />
              </Field>
              <Field label={packMode === 'catalog' ? 'Starting range (km)' : 'Range (km)'}>
                <Input type="number" value={form.range} onChange={(e) => set('range', e.target.value)} />
              </Field>
              <Field label="Top speed (km/h)">
                <Input type="number" value={form.topSpeed} onChange={(e) => set('topSpeed', e.target.value)} />
              </Field>
            </div>
            {packMode !== 'catalog' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Battery type">
                  <Input value={form.batteryType} onChange={(e) => set('batteryType', e.target.value)} placeholder="Lithium-ion (LFP)" />
                </Field>
                <Field label="Battery capacity">
                  <Input value={form.batteryCapacity} onChange={(e) => set('batteryCapacity', e.target.value)} placeholder="48V / 24Ah" />
                </Field>
              </div>
            )}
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
        title="Batteries"
        hint={
          packMode === 'catalog'
            ? 'Tick the packs this model can be sold with. Price and range update on their own.'
            : 'These packs are typed by hand. Switch to the battery list to stop retyping them.'
        }
        action={packMode === 'custom' ? (
          <Button type="button" variant="secondary" size="sm" onClick={addVariant}>
            Add pack
          </Button>
        ) : (
          <Button variant="secondary" size="sm" to="/admin/batteries">
            Edit batteries
          </Button>
        )}
      >
        {packMode === 'catalog' ? (
          <div className="space-y-3">
            {!batteries.length ? (
              <p className="rounded-xl bg-white px-3 py-2.5 text-sm text-muted ring-1 ring-line">
                No batteries in the list yet. Add Standard, Lithium Pro, or any other pack once,
                then come back and tick them here.
              </p>
            ) : (
              <div className="space-y-2">
                {batteries.map((battery) => {
                  const selected = options.some((opt) => opt.id === battery.id);
                  const pack = preview.find((item) => item.id === battery.id);
                  const showCustom = selected && pack && !pack.isReference && (
                    customPackId === battery.id || pack.customPrice || pack.customRange
                  );
                  return (
                    <div key={battery.id} className="rounded-xl bg-white p-3 ring-1 ring-line">
                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4 shrink-0 rounded border-line text-brand-600 focus:ring-brand-500"
                          checked={selected}
                          onChange={() => toggleBattery(battery.id)}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-heading">{battery.name}</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                            {batteryCapacityLabel(battery)}
                            {battery.warranty ? ` · ${battery.warranty}` : ''}
                            {' · '}
                            {formatExtraPrice(battery.extraPrice)}
                            {' · '}
                            {formatExtraKm(battery.extraKm)}
                          </span>
                          {pack && (
                            <span className="mt-1 block text-sm font-bold text-heading">
                              {formatINR(pack.price)} · {pack.range} km
                              {pack.isReference ? ' · starting pack' : ''}
                            </span>
                          )}
                        </span>
                      </label>
                      {pack?.customPrice || pack?.customRange ? (
                        <p className="mt-2 text-[11px] font-medium text-amber-700">
                          This model keeps its own price or range. Changing the battery list will not move it.
                        </p>
                      ) : null}
                      {showCustom && pack && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <Field label="Price on this model (₹)">
                            <Input
                              type="number"
                              value={options.find((opt) => opt.id === battery.id)?.price ?? pack.listPrice}
                              onChange={(e) => setOptionField(battery.id, 'price', e.target.value)}
                            />
                          </Field>
                          <Field label="Range on this model (km)">
                            <Input
                              type="number"
                              value={options.find((opt) => opt.id === battery.id)?.range ?? pack.listRange}
                              onChange={(e) => setOptionField(battery.id, 'range', e.target.value)}
                            />
                          </Field>
                        </div>
                      )}
                      {selected && pack && !pack.isReference && (
                        <div className="mt-2 flex flex-wrap gap-3">
                          {!showCustom && (
                            <button
                              type="button"
                              className="text-[11px] font-semibold text-brand-700"
                              onClick={() => setCustomPackId(battery.id)}
                            >
                              Different price or range on this model
                            </button>
                          )}
                          {(pack.customPrice || pack.customRange) && (
                            <button
                              type="button"
                              className="text-[11px] font-semibold text-brand-700"
                              onClick={() => {
                                setOptions((opts) => opts.map((opt) => {
                                  if (opt.id !== battery.id) return opt;
                                  const next = { ...opt };
                                  delete next.price;
                                  delete next.range;
                                  return next;
                                }));
                                setCustomPackId(null);
                              }}
                            >
                              Use the list price and range
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {switchNote && (
              <p className="text-[11px] font-medium text-amber-700">{switchNote}</p>
            )}
            <button type="button" className="text-[11px] font-semibold text-muted underline" onClick={typeByHand}>
              Type each pack by hand instead
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl bg-white px-3 py-2.5 text-sm text-muted ring-1 ring-line">
              {batteries.length ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p>Use the battery list and the website will do the price and range maths.</p>
                  <Button type="button" variant="secondary" size="sm" onClick={useBatteryList}>
                    Use battery list
                  </Button>
                </div>
              ) : (
                <p>
                  Add your batteries once under Batteries, then tick them on each scooty.
                </p>
              )}
            </div>
            {!hasManualPacks ? (
              <p className="rounded-xl bg-white px-3 py-2.5 text-sm text-muted ring-1 ring-line">
                No packs yet. The price and battery above are used on the website.
              </p>
            ) : (
              (form.variants || []).map((variant, index) => {
                const title = variant.name?.trim() || `Battery pack ${index + 1}`;
                return (
                  <div key={index} className="rounded-xl bg-white p-3 ring-1 ring-line sm:p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-sm font-semibold text-heading">{title}</p>
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeVariant(index)}>
                        Remove
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Pack name">
                        <Input
                          value={variant.name}
                          onChange={(e) => setVariant(index, 'name', e.target.value)}
                          placeholder={index === 0 ? 'Standard' : 'Lithium Pro'}
                        />
                      </Field>
                      <Field label="Price (₹)">
                        <Input
                          type="number"
                          value={variant.price}
                          onChange={(e) => setVariant(index, 'price', e.target.value)}
                        />
                      </Field>
                      <Field label="Battery type">
                        <Input
                          value={variant.batteryType}
                          onChange={(e) => setVariant(index, 'batteryType', e.target.value)}
                          placeholder="Standard battery"
                        />
                      </Field>
                      <Field label="Battery capacity">
                        <Input
                          value={variant.batteryCapacity}
                          onChange={(e) => setVariant(index, 'batteryCapacity', e.target.value)}
                          placeholder="48V / 24Ah"
                        />
                      </Field>
                      <Field label="Battery warranty">
                        <Input
                          value={variant.batteryWarranty}
                          onChange={(e) => setVariant(index, 'batteryWarranty', e.target.value)}
                          placeholder="6 months"
                        />
                      </Field>
                      <Field label="Range (km)">
                        <Input
                          type="number"
                          value={variant.range}
                          onChange={(e) => setVariant(index, 'range', e.target.value)}
                        />
                      </Field>
                    </div>
                  </div>
                );
              })
            )}
          </div>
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
