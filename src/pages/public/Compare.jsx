import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, X, GitCompare } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { Reveal } from '@/components/common/Reveal';
import { ScooterImage } from '@/components/common/ScooterImage';
import { Select } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScooterCardSkeleton } from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { cn, formatINR } from '@/lib/utils';
import { emiFrom } from '@/lib/finance';
import { useFinance } from '@/context/FinanceSettingsContext';
import { EMI_DISCLAIMER, EMI_DISCLAIMER_NOTE } from '@/config/finance';
import { trackEvent, EVENT } from '@/lib/tracking';
import { breadcrumbList } from '@/lib/schemaHelpers';
import {
  formatVariantSpec,
} from '@/lib/scooterVariants';
import { ShowroomCtaRow } from '@/components/seo/SeoLandingLayout';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { quoteScooterPrice } from '@/lib/salePrice';
import { bestBundleEstimate, lowestAvailableBundle, packWarrantyText, selectableBundlePacks } from '@/lib/bundlePresentation';
import { BestBundleRange, BundleEntryLabel } from '@/features/scooters/BundleSummary';

const MAX_SLOTS = 3;
const LABEL_W = '8.75rem';

function compareEntry(scooter, offers) {
  return lowestAvailableBundle(scooter, (price) => quoteScooterPrice(price, scooter.id, offers, scooter));
}

function compareEmi(scooter, offers, settings) {
  const entry = compareEntry(scooter, offers);
  return entry ? emiFrom({ price: entry.priced.sale, settings }) : null;
}

function compareRows(settings, t, offers) {
  return [
    {
      id: 'price',
      label: t('cmp.price'),
      get: (s) => <ComparePrice scooter={s} offers={offers} />,
      compareKey: (s) => compareEntry(s, offers)?.priced.sale ?? null,
    },
    {
      id: 'emi',
      label: t('cmp.emi'),
      get: (s) => {
        const emi = compareEmi(s, offers, settings);
        return emi == null ? t('pdp.priceUnavailable') : `${formatINR(emi)}/mo*`;
      },
      compareKey: (s) => compareEmi(s, offers, settings),
    },
    {
      id: 'range',
      label: t('pdp.range'),
      get: (s) => bestBundleEstimate(s) ? <BestBundleRange scooter={s} /> : null,
      compareKey: (s) => bestBundleEstimate(s)?.max ?? null,
    },
    { id: 'topSpeed', label: t('pdp.topSpeed'), get: (s) => `${s.topSpeed} km/h` },
    { id: 'batteryCapacity', label: t('pdp.batteryCapacity'), get: (s) => formatVariantSpec(s, 'batteryCapacity') },
    { id: 'batteryType', label: t('pdp.batteryType'), get: (s) => formatVariantSpec(s, 'batteryType') },
    { id: 'batteryWarranty', label: t('pdp.batteryWarranty'), get: (s) => {
      const packs = selectableBundlePacks(s);
      if (!packs.length) return s.publishedCatalog ? null : packWarrantyText(s.batteryWarranty);
      return [...new Set(packs.map((pack) => packWarrantyText(pack.batteryWarranty)).filter(Boolean))].join(' / ');
    } },
    { id: 'charging', label: t('cmp.charging'), get: (s) => s.chargingTime },
    { id: 'motor', label: t('pdp.motor'), get: (s) => s.motor },
    { id: 'weight', label: t('pdp.weight'), get: (s) => s.weight },
    { id: 'load', label: t('pdp.load'), get: (s) => s.loadCapacity },
    { id: 'warranty', label: t('pdp.warranty'), get: (s) => s.warranty },
  ];
}

function stickyLabelClass(even) {
  return cn(
    'sticky left-0 z-20 border-r border-line shadow-[4px_0_8px_-4px_rgba(15,23,42,0.14)]',
    even ? 'bg-surface-alt' : 'bg-surface',
  );
}

function ComparePrice({ scooter, offers }) {
  const { t } = useLocale();
  const entry = compareEntry(scooter, offers);
  if (!entry) return t('pdp.priceUnavailable');
  const range = entry.priced;
  return (
    <div>
      <BundleEntryLabel pack={entry.pack} className="text-[11px] font-semibold text-body" />
      <span className={range.onSale ? 'block font-extrabold text-red-600' : 'block'}>{formatINR(range.sale)}</span>
      {range.onSale && <span className="block text-[11px] text-muted line-through">{formatINR(range.list)}</span>}
    </div>
  );
}

function CompactSlot({ scooter, options, onChange, onRemove, canRemove, offers }) {
  return (
    <div className="relative flex min-w-[9.5rem] items-center gap-2 p-2 sm:min-w-[10.5rem] sm:p-2.5">
      <ScooterImage
        src={scooter.images?.[0]}
        hue={scooter.hue}
        name={scooter.name}
        alt={`${scooter.name} electric scooter`}
        thumbnail
        className="w-14 shrink-0 rounded-lg [--photo-thumb:2.75rem] sm:w-[3.25rem]"
      />
      <div className="min-w-0 flex-1">
        <Select
          value={scooter.id}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 px-2 text-xs font-semibold"
          aria-label={`Change ${scooter.name}`}
        >
          {options.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <p className="mt-0.5 break-words text-[11px] font-bold text-heading sm:text-xs">
          <ComparePrice scooter={scooter} offers={offers} />
        </p>
      </div>
      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="shrink-0 rounded-dealer p-1 text-muted ring-1 ring-line transition hover:bg-surface-alt hover:text-ink"
          aria-label={`Remove ${scooter.name}`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function CompactAddSlot({ options, onAdd, addLabel }) {
  return (
    <div className="flex min-w-[9.5rem] items-center gap-2 border-l border-dashed border-line p-2 sm:min-w-[10.5rem] sm:p-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 ring-1 ring-brand-100">
        <Plus className="h-4 w-4" />
      </span>
      <Select onChange={(e) => onAdd(e.target.value)} value="" className="h-8 min-w-0 flex-1 px-2 text-xs">
        <option value="" disabled>
          {addLabel}
        </option>
        {options.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>
    </div>
  );
}

function CompareGrid({ chosen, rows, available, onSwap, onRemove, onAdd, optionsFor, addLabel, modelsLabel, swipeHint, offers }) {
  const showAdd = chosen.length < MAX_SLOTS && available.length > 0;
  const colCount = chosen.length + (showAdd ? 1 : 0);
  const gridCols = `${LABEL_W} repeat(${colCount}, minmax(9.5rem, 1fr))`;

  return (
    <div className="overflow-hidden border border-line bg-white shadow-soft">
      <p className="border-b border-line bg-surface-alt px-3 py-2 text-[10px] font-bold tracking-tight text-muted sm:hidden">
        {swipeHint}
      </p>

      <div className="isolate overflow-x-auto overscroll-x-contain focus-visible:ring-inset" role="region" aria-label={modelsLabel} tabIndex={0}>
        <div
          className="grid min-w-max border-collapse"
          style={{ gridTemplateColumns: gridCols }}
        >
          {/* Header row — scrolls with columns; only spec labels stick below */}
          <div
            className={cn(
              'sticky left-0 z-30 border-b border-r border-line bg-surface-alt px-3 py-2.5',
              'text-[10px] font-bold tracking-tight text-muted shadow-[4px_0_8px_-4px_rgba(15,23,42,0.14)]',
            )}
          >
            {modelsLabel}
          </div>

          {chosen.map((s, i) => (
            <div
              key={s.id}
              className={cn(
                'border-b border-line bg-surface-alt',
                i < chosen.length - 1 || showAdd ? 'border-r border-line' : '',
              )}
            >
              <CompactSlot
                scooter={s}
                options={optionsFor(s.id)}
                onChange={(id) => onSwap(s.id, id)}
                onRemove={() => onRemove(s.id)}
                canRemove={chosen.length > 1}
                offers={offers}
              />
            </div>
          ))}

          {showAdd && (
            <div className="border-b border-line bg-surface-alt">
              <CompactAddSlot options={available} onAdd={onAdd} addLabel={addLabel} />
            </div>
          )}

          {/* Spec rows */}
          {rows.map((row, ri) => {
            const even = ri % 2 === 1;
            const values = chosen.map((s) => row.get(s));
            const keys = chosen.map((s) => (row.compareKey ? row.compareKey(s) : row.get(s)));
            const differs = new Set(keys.map((k) => String(k))).size > 1;
            const isKeyRow = row.id === 'price' || row.id === 'range' || row.id === 'emi';

            return (
              <div key={row.id || row.label} className="contents">
                <div
                  className={cn(
                    stickyLabelClass(even),
                    'border-b border-line px-3 py-3 text-xs font-semibold text-heading sm:text-sm',
                    differs && isKeyRow && 'text-brand-700',
                    ri === rows.length - 1 && 'border-b-0',
                  )}
                >
                  {row.label}
                </div>

                {chosen.map((s, ci) => (
                  <div
                    key={s.id}
                    className={cn(
                      'border-b border-line px-3 py-3 text-xs leading-snug sm:text-sm',
                      even ? 'bg-surface-alt' : 'bg-surface',
                      differs
                        ? 'font-semibold text-heading bg-brand-50/70'
                        : 'text-body',
                      ci < chosen.length - 1 || showAdd ? 'border-r border-line' : '',
                      ri === rows.length - 1 && 'border-b-0',
                    )}
                  >
                    {values[ci]}
                  </div>
                ))}

                {showAdd && (
                  <div
                    className={cn(
                      'border-b border-line px-3 py-3',
                      even ? 'bg-surface-alt' : 'bg-surface',
                      ri === rows.length - 1 && 'border-b-0',
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Compare() {
  const { data: scooters, loading } = useAsync(() => getScooters(), []);
  const { settings } = useFinance();
  const { t } = useLocale();
  const { offers } = useSaleOffers();
  const rows = compareRows(settings, t, offers);
  const [selected, setSelected] = useState([]);
  const tracked = useRef(false);

  useEffect(() => {
    if (scooters?.length && selected.length === 0) {
      setSelected(scooters.slice(0, 2).map((s) => s.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scooters]);

  useEffect(() => {
    if (selected.length >= 2 && !tracked.current) {
      tracked.current = true;
      trackEvent(EVENT.COMPARE_USED, { ids: selected });
    }
  }, [selected]);

  const chosen = useMemo(
    () => selected.map((id) => scooters?.find((s) => s.id === id)).filter(Boolean),
    [selected, scooters],
  );

  const available = scooters?.filter((s) => !selected.includes(s.id)) || [];

  const addSlot = (id) => {
    if (!id || selected.includes(id) || selected.length >= MAX_SLOTS) return;
    setSelected((s) => [...s, id]);
  };

  const remove = (id) => setSelected((s) => s.filter((x) => x !== id));

  const swap = (oldId, newId) => {
    if (!newId || oldId === newId) return;
    setSelected((s) => s.map((id) => (id === oldId ? newId : id)));
  };

  const optionsFor = (currentId) =>
    scooters?.filter((s) => !selected.includes(s.id) || s.id === currentId) || [];

  return (
    <>
      <SEO
        title="Compare Electric Scooters | Biswajit Power Hub"
        description="Compare electric scooter models side by side — price, range, battery options. Biswajit Power Hub, Berhampore."
        path="/compare"
        jsonLd={breadcrumbList([
          { name: 'Home', path: '/' },
          { name: 'Compare', path: '/compare' },
        ])}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow={t('cmp.eyebrow')}
        title={t('cmp.h1')}
        subtitle={t('cmp.sub')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.compare') }]}
      />

      <div className="container-px py-6 sm:py-8">
        {loading ? (
          <div className="flex gap-3 overflow-hidden">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="min-w-[9rem] shrink-0">
                <ScooterCardSkeleton />
              </div>
            ))}
          </div>
        ) : chosen.length === 0 ? (
          <EmptyState icon={GitCompare} title="Pick scooters to compare" description="Add models below to begin." />
        ) : chosen.length === 1 ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {chosen.map((s) => (
                <div key={s.id} className="border border-line">
                  <CompactSlot
                    scooter={s}
                    options={optionsFor(s.id)}
                    onChange={(id) => swap(s.id, id)}
                    onRemove={() => remove(s.id)}
                    canRemove={false}
                  />
                </div>
              ))}
              {available.length > 0 && (
                <div className="border border-dashed border-line">
                  <CompactAddSlot options={available} onAdd={addSlot} addLabel={t('cmp.add')} />
                </div>
              )}
            </div>
            <p className="rounded-2xl bg-[#F6F7F4] px-4 py-3 text-center text-sm text-ink">
              {t('cmp.needOne')}
            </p>
          </div>
        ) : (
          <Reveal>
            <CompareGrid
              chosen={chosen}
              rows={rows}
              available={available}
              onSwap={swap}
              onRemove={remove}
              onAdd={addSlot}
              optionsFor={optionsFor}
              addLabel={t('cmp.add')}
              modelsLabel={t('cmp.models')}
              swipeHint={t('cmp.swipe')}
              offers={offers}
            />
            <p className="mt-4 text-xs text-muted">
              {EMI_DISCLAIMER} {EMI_DISCLAIMER_NOTE}
            </p>
          </Reveal>
        )}

        <div className="mt-10 rounded-[28px] bg-[#F6F7F4] p-5 sm:mt-12 sm:p-8">
          <p className="font-display text-2xl font-normal tracking-tight text-ink">{t('cmp.ready')}</p>
          <p className="mt-1 text-sm text-muted">
            {t('cmp.readyHint')}
          </p>
          <div className="mt-5">
            <ShowroomCtaRow from="compare" />
          </div>
        </div>
      </div>
    </>
  );
}
