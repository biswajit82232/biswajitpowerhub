import { Check } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { getCheapestVariant, getScooterVariants } from '@/lib/scooterVariants';
import { useSaleOffers } from '@/context/SaleOffersContext';

export function VariantSelector({ scooter, selectedId, onChange }) {
  const { quote } = useSaleOffers();
  const variants = getScooterVariants(scooter);
  if (variants.length < 2) return null;

  const cheapest = getCheapestVariant(scooter);
  const minPrice = cheapest?.price ?? null;
  const startingName = cheapest?.name || 'starting pack';
  const ranges = variants.map((v) => v.range).filter((r) => typeof r === 'number');
  const maxRange = ranges.length ? Math.max(...ranges) : null;

  return (
    <div className="mt-5">
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted sm:mb-3 sm:text-xs">
        Choose your battery
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
        {variants.map((variant) => {
          const selected = variant.id === selectedId;
          const priced = quote(variant.price, scooter.id);
          const cheapestQuote = minPrice != null ? quote(minPrice, scooter.id) : null;
          const priceDelta =
            cheapestQuote && priced.sale > cheapestQuote.sale
              ? priced.sale - cheapestQuote.sale
              : null;
          const isBestRange = maxRange != null && variant.range === maxRange;
          const isStarting = cheapest && variant.id === cheapest.id;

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
                  <span className="font-display text-sm font-bold text-heading sm:text-base">
                    {variant.name}
                  </span>
                  {isBestRange && (
                    <span className="ml-1.5 inline-flex rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-sky-700 ring-1 ring-sky-100">
                      Max range
                    </span>
                  )}
                </div>
                {selected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white sm:h-6 sm:w-6">
                    <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>

              <p className={`mt-1.5 font-display text-xl font-normal leading-none tracking-tight sm:mt-2 sm:text-2xl ${priced.onSale ? 'text-red-600' : 'text-ink'}`}>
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

              {variant.range != null && (
                <p className="mt-2 text-sm font-semibold text-heading sm:mt-3">
                  Up to {variant.range} km
                  <span className="ml-1 font-medium text-muted">per charge</span>
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
