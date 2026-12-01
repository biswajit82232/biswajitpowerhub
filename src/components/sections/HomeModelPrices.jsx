import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { riseProps } from '@/lib/motion';
import { ScooterImage } from '@/components/common/ScooterImage';
import { SalePriceStack } from '@/components/common/SaleMark';
import { useFinance } from '@/context/FinanceSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { emiFrom } from '@/lib/finance';
import { buildShowroomGuides, sortByShowroomPrice } from '@/lib/shopperGuide';
import { getStartingPrice } from '@/lib/scooterVariants';
import { formatINR } from '@/lib/utils';

const ROLE_CLASS = {
  lowest: 'bg-navy text-white',
  bestDeal: 'bg-red-600 text-white',
  value: 'bg-emerald-700 text-white',
  next: 'bg-surface-alt text-navy ring-1 ring-line',
};

/**
 * Horizontal price board. Cheapest payable price first, with up to three
 * honest labels (lowest price, best rupee save, most km per rupee).
 */
export function HomeModelPrices({ scooters = [] }) {
  const { t } = useLocale();
  const { quote, offers } = useSaleOffers();
  const { settings } = useFinance();
  const { photos } = useSitePhotos();

  if (!scooters.length) return null;

  const guides = buildShowroomGuides(scooters, offers);
  const roleById = new Map(guides.map((guide) => [guide.id, guide.role]));
  const board = sortByShowroomPrice(scooters, offers);
  return (
    <section className="border-b border-line bg-surface-alt py-16 sm:py-20" aria-labelledby="prices-heading">
      <div className="container-px">
        <motion.h2 id="prices-heading" className="dealer-section-title" {...riseProps()}>
          {t('home.prices')}
        </motion.h2>
        <p className="mt-3 max-w-lg text-sm text-muted sm:text-base">
          {t('home.pricesHint')}
        </p>
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {board.map((scooter, index) => {
            const priceQuote = quote(getStartingPrice(scooter), scooter.id);
            const emi = emiFrom({ price: priceQuote.sale, settings });
            const role = roleById.get(String(scooter.id));
            const imgSrc = photos?.models?.[scooter.id]?.url || scooter.images?.[0];
            return (
              <motion.li
                key={scooter.id}
                {...riseProps(index * 0.08)}
                whileHover={{ y: -6, scale: 1.02 }}
              >
                <Link
                  to={`/scooters/${scooter.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[24px] bg-white ring-1 ring-black/5"
                >
                  <ScooterImage
                    src={imgSrc}
                    alt=""
                    hue={scooter.hue}
                    name=""
                    width={480}
                    height={360}
                    loading="lazy"
                    className="aspect-[4/3] w-full bg-surface-alt"
                    fit="cover"
                  />
                  <span className="flex flex-1 flex-col p-4">
                    {role ? (
                      <span className={`mb-2 inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${ROLE_CLASS[role] || ROLE_CLASS.next}`}>
                        {t(`guide.${role}`)}
                      </span>
                    ) : null}
                    <span className="font-display text-2xl font-normal tracking-tight text-ink">
                      {scooter.name}
                    </span>
                    <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                      {t('home.yoursFrom')}
                    </span>
                    <SalePriceStack quote={priceQuote} size="sm" align="start" className="mt-2" caption={false} />
                    <span className="mt-auto pt-2 text-xs font-semibold text-brand-700">
                      {t('card.emiFrom', { amount: formatINR(emi) })}
                    </span>
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
