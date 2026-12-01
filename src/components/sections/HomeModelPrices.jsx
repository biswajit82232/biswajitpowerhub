import { useState } from 'react';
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
  const [pack, setPack] = useState('standard');

  if (!scooters.length) return null;

  const guides = buildShowroomGuides(scooters, offers);
  const roleById = new Map(guides.map((guide) => [guide.id, guide.role]));
  const board = sortByShowroomPrice(scooters, offers);
  return (
    <section className="bg-white py-8 sm:py-14" aria-labelledby="prices-heading">
      <div className="container-px">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <motion.h2 id="prices-heading" className="dealer-section-title" {...riseProps()}>
            {t('home.family')}
          </motion.h2>
          <div className="inline-flex w-fit rounded-full bg-[#F3F4F1] p-1" role="group" aria-label={t('home.batteryStandard')}>
            {[
              ['standard', t('home.batteryStandard')],
              ['lithium-pro', t('home.batteryLithium')],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPack(id)}
                className={`rounded-full px-4 py-2 text-sm font-medium ${pack === id ? 'bg-ink text-white' : 'text-ink'}`}
                aria-pressed={pack === id}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-8 flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
          {board.map((scooter, index) => {
            const variant = (scooter.variants || []).find((item) => item.id === pack) || { price: getStartingPrice(scooter), range: null };
            const priceQuote = quote(variant.price, scooter.id);
            const emi = emiFrom({ price: priceQuote.sale, settings });
            const role = roleById.get(String(scooter.id));
            const imgSrc = photos?.models?.[scooter.id]?.url || scooter.images?.[0];
            return (
              <motion.li
                key={scooter.id}
                className="w-[min(22rem,82vw)] shrink-0 snap-start"
                {...riseProps(index * 0.08)}
              >
                <Link
                  to={`/scooters/${scooter.id}`}
                  className="flex h-full min-h-[28rem] flex-col overflow-hidden rounded-[28px] bg-[#F6F7F4] ring-1 ring-black/5"
                >
                  <ScooterImage
                    src={imgSrc}
                    alt=""
                    hue={scooter.hue}
                    name=""
                    width={480}
                    height={360}
                    loading="lazy"
                    className="aspect-[4/3] w-full bg-white"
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
                    <span className="mt-auto pt-3 text-xs font-semibold text-brand-700">
                      {variant.range ? `${variant.range} km · ` : ''}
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
