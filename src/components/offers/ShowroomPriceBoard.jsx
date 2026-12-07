import { Link } from 'react-router-dom';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { SalePriceStack } from '@/components/common/SaleMark';
import { quoteStartingPrice } from '@/lib/salePrice';
import { useLocale } from '@/context/LocaleContext';

/** Models whose website price is coming from a showroom offer. */
export function ShowroomPriceBoard() {
  const { t } = useLocale();
  const { offers } = useSaleOffers();
  const { data: scooters } = useAsync(() => getScooters(), []);
  const rows = (scooters || [])
    .map((scooter) => ({ scooter, quote: quoteStartingPrice(scooter, offers) }))
    .filter((row) => row.quote.onSale);

  if (!rows.length) return null;

  return (
    <section className="border-b border-line bg-white" aria-labelledby="showroom-prices-heading">
      <div className="container-px py-10 sm:py-14">
        <h2 id="showroom-prices-heading" className="dealer-section-title">
          {t('off.prices')}
        </h2>
        <p className="mt-3 max-w-xl text-sm text-body">{t('off.pricesHint')}</p>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {rows.map(({ scooter, quote }) => (
            <li key={scooter.id} className="flex flex-wrap items-end justify-between gap-4 py-5">
              <div>
                <Link to={`/scooters/${scooter.id}`} className="font-display text-2xl font-normal tracking-tight text-ink hover:text-[#3F6B12]">
                  {scooter.name}
                </Link>
                {quote.offer?.title ? (
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3F6B12]">
                    {quote.offer.title}
                  </p>
                ) : null}
              </div>
              <SalePriceStack quote={quote} size="md" caption={false} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
