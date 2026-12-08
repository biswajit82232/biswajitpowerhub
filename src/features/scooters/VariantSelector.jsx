import { knownDetailText, modelDetailCapacity, positiveDetailNumber } from '@/lib/modelDetailFacts';
import { Check } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { getCheapestVariant, getScooterVariants, shouldShowVariantSelector } from '@/lib/scooterVariants';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { useLocale } from '@/context/LocaleContext';
import { hasVerifiedPackPrices } from '@/lib/verifiedPricing';

export function VariantSelector({ scooter, selectedId, onChange, showPrices = hasVerifiedPackPrices(scooter) }) {
  const { quote } = useSaleOffers();
  const { t, locale } = useLocale();
  const bn = locale === 'bn';
  const number = new Intl.NumberFormat(bn ? 'bn-IN' : 'en-IN', { maximumFractionDigits: 2 });
  const variants = getScooterVariants(scooter);
  if (!shouldShowVariantSelector(scooter, selectedId)) return null;

  const cheapest = getCheapestVariant(scooter);
  const minPrice = cheapest?.price ?? null;
  const startingName = cheapest?.name || 'starting pack';
  const ranges = variants.map((v) => positiveDetailNumber(v.range)).filter((r) => r !== null);
  const maxRange = ranges.length ? Math.max(...ranges) : null;
  const many = variants.length > 2;

  return (
    <div className="mt-5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted sm:text-xs">
          {variants.length ? t('pdp.chooseBattery') : t('pdp.selectedBatteryUnavailable')}
        </p>
        {selectedId && !variants.some((variant) => variant.id === selectedId) ? (
          <button type="button" onClick={() => onChange(null)} className="min-h-10 rounded-lg px-2 text-xs font-semibold text-brand-800 underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
            {t('pdp.clearSavedBatteryChoice')}
          </button>
        ) : null}
      </div>
      {!variants.length ? <p role="status" className="rounded-xl border border-line bg-surface-alt p-3 text-sm text-body">{t('pdp.noCompatibleBatteryAvailable')}</p> : null}
      <div
        className={
          many
            ? 'grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3'
            : 'grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3'
        }
      >
        {variants.map((variant) => {
          const selected = variant.id === selectedId;
          const priced = quote(variant.price, scooter.id);
          const cheapestQuote = minPrice != null ? quote(minPrice, scooter.id) : null;
          const priceDelta =
            cheapestQuote && priced.sale > cheapestQuote.sale
              ? priced.sale - cheapestQuote.sale
              : null;
          const range = positiveDetailNumber(variant.range);
          const isBestRange = maxRange != null && range === maxRange;
          const isStarting = cheapest && variant.id === cheapest.id;
          const capacity = modelDetailCapacity(variant);
          const meta = [capacity != null ? `${number.format(capacity)} Ah` : null, knownDetailText(variant.batteryType)].filter(Boolean).join(' · ');

          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => onChange(variant.id)}
              aria-pressed={selected}
              className={`relative rounded-xl px-3.5 py-3.5 text-left transition-all duration-200 sm:rounded-2xl sm:px-4 sm:py-4 ${
                selected
                  ? 'bg-brand-50 shadow-soft ring-2 ring-brand-500'
                  : 'bg-surface ring-1 ring-line hover:ring-brand-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-heading sm:text-base">
                      {variant.name}
                    </span>
                    {isBestRange && (
                      <span className="inline-flex rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-sky-700 ring-1 ring-sky-100">
                        Max range
                      </span>
                    )}
                    {isStarting && (
                      <span className="inline-flex rounded-md bg-surface-alt px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-muted ring-1 ring-line">
                        Starting
                      </span>
                    )}
                  </div>
                  {meta ? (
                    <p className="mt-1 text-[11px] leading-snug text-muted sm:text-xs">{meta}</p>
                  ) : null}
                </div>
                {selected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white sm:h-6 sm:w-6">
                    <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-end justify-between gap-3 sm:mt-2.5">
                <div className="min-w-0">
                  {showPrices ? (
                    <>
                      <p className={`font-display font-normal leading-none tracking-tight ${
                        many ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
                      } ${priced.onSale ? 'text-red-600' : 'text-ink'}`}>
                        {formatINR(priced.sale)}
                      </p>
                      {priced.onSale ? (
                        <p className="mt-1 text-xs font-medium text-muted line-through">
                          {formatINR(priced.list)}
                        </p>
                      ) : null}
                      {priceDelta != null ? (
                        <p className="mt-1 text-xs font-semibold text-brand-700">
                          +{formatINR(priceDelta)} vs {startingName}
                        </p>
                      ) : isStarting ? (
                        <p className="mt-1 text-xs font-medium text-muted">Starting pack</p>
                      ) : null}
                    </>
                  ) : <p className="max-w-36 text-xs font-semibold leading-snug text-muted">{t('pdp.priceUnavailable')}</p>}
                </div>
                {range != null && (
                  <p className="shrink-0 rounded-lg bg-white/80 px-2 py-1.5 text-right text-sm font-bold text-heading ring-1 ring-brand-100 sm:rounded-xl sm:px-2.5">
                    {number.format(range)} {bn ? 'কিমি' : 'km'}
                    <span className="mt-0.5 block text-[10px] font-medium text-muted">{bn ? 'প্রতি চার্জে' : 'per charge'}</span>
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
