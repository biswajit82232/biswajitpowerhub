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
  lowest: 'bg-ink text-white',
  bestDeal: 'bg-red-600 text-white',
  value: 'bg-emerald-700 text-white',
  next: 'bg-white text-ink ring-1 ring-black/10',
};

function ModelCard({ scooter, role, priceQuote, emi, range, imgSrc, t }) {
  const colours = (scooter.colors || []).filter(Boolean).slice(0, 3);
  return (
    <motion.li
      className="min-w-0"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={`/scooters/${scooter.id}`}
        className="group flex h-full min-h-[17rem] flex-col overflow-hidden rounded-2xl border border-[#e8e5df] bg-[#f6f5f1] shadow-[0_8px_22px_rgba(23,25,27,0.045)] transition duration-300 hover:-translate-y-1 hover:border-[#d5d0c8] hover:bg-white hover:shadow-[0_18px_40px_rgba(23,25,27,0.11)] sm:min-h-[21rem]"
      >
        <ScooterImage
          src={imgSrc}
          alt=""
          hue={scooter.hue}
          name=""
          width={480}
          height={360}
          loading="lazy"
          className="aspect-[1.5/1] w-full bg-white sm:aspect-[4/3]"
          fit="cover"
        />
        <span className="flex flex-1 flex-col p-3 sm:p-4">
          {role === 'bestDeal' || role === 'lowest' ? (
            <span className={`mb-2 inline-flex w-fit px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${ROLE_CLASS[role]}`}>
              {t(`guide.${role}`)}
            </span>
          ) : null}
          <span className="font-display text-lg font-semibold tracking-tight text-ink sm:text-2xl">
            {scooter.name}
          </span>
          {colours.length ? (
            <span className="mt-2 text-xs text-muted" aria-label={t('home.modelTheme')}>
              {colours.join(' · ')}
            </span>
          ) : null}
          <span className="mt-3 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
            {t('home.yoursFrom')}
          </span>
          <SalePriceStack quote={priceQuote} size="sm" align="start" className="mt-1.5" caption={false} />
          <span className="mt-auto pt-3 text-xs font-semibold text-brand-700">
            {range ? `${range} km · ` : ''}
            {t('card.emiFrom', { amount: formatINR(emi) })}
          </span>
        </span>
      </Link>
    </motion.li>
  );
}

/**
 * All available models, ordered by current starting price.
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

  const cards = board.map((scooter) => {
    const variant = (scooter.variants || []).find((item) => item.id === pack) || { price: getStartingPrice(scooter), range: null };
    const priceQuote = quote(variant.price, scooter.id);
    return (
      <ModelCard
        key={scooter.id}
        scooter={scooter}
        role={roleById.get(String(scooter.id))}
        priceQuote={priceQuote}
        emi={emiFrom({ price: priceQuote.sale, settings })}
        range={variant.range}
        imgSrc={photos?.models?.[scooter.id]?.url || scooter.images?.[0]}
        t={t}
      />
    );
  });

  return (
    <ModelRow
      title={t('home.family')}
      pack={pack}
      onPack={setPack}
      standardLabel={t('home.batteryStandard')}
      lithiumLabel={t('home.batteryLithium')}
      cards={cards}
    />
  );
}

function ModelRow({ title, pack, onPack, standardLabel, lithiumLabel, cards }) {
  return (
    <section className="overflow-hidden bg-white py-8 sm:py-14" aria-labelledby="prices-heading">
      <div className="container-px">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <motion.h2 id="prices-heading" className="dealer-section-title" {...riseProps()}>
            {title}
          </motion.h2>
          <div className="inline-flex w-fit rounded-full bg-[#F3F4F1] p-1" role="group" aria-label={standardLabel}>
            {[
              ['standard', standardLabel],
              ['lithium-pro', lithiumLabel],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onPack(id)}
                className={`rounded-full px-4 py-2 text-sm font-medium ${pack === id ? 'bg-ink text-white' : 'text-ink'}`}
                aria-pressed={pack === id}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="container-px">
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:gap-4 lg:grid-cols-4" aria-label={title}>
          {cards}
        </ul>
      </div>
    </section>
  );
}
