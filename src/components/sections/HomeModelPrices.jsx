import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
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

const DRIFT_PX_PER_SEC = 36;

const THEME_DOT = {
  blue: 'bg-sky-500',
  teal: 'bg-teal-500',
  sky: 'bg-sky-400',
  green: 'bg-emerald-500',
  indigo: 'bg-indigo-500',
  cyan: 'bg-cyan-500',
};

function ModelCard({ scooter, role, priceQuote, emi, range, imgSrc, t }) {
  const colours = (scooter.colors || []).filter(Boolean).slice(0, 4);
  return (
    <li className="w-[min(20rem,78vw)] shrink-0 snap-start">
      <Link
        to={`/scooters/${scooter.id}`}
        className="flex h-full min-h-[26rem] flex-col overflow-hidden rounded-[28px] bg-[#F6F7F4] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:ring-black/10"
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
          {colours.length ? (
            <span className="mt-2 flex flex-wrap items-center gap-1.5" aria-label={t('home.modelTheme')}>
              <span className={`h-2.5 w-2.5 rounded-full ${THEME_DOT[scooter.hue] || THEME_DOT.blue}`} aria-hidden />
              {colours.map((colour) => (
                <span
                  key={colour}
                  className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted ring-1 ring-black/5"
                >
                  {colour}
                </span>
              ))}
            </span>
          ) : scooter.hue ? (
            <span className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted">
              <span className={`h-2.5 w-2.5 rounded-full ${THEME_DOT[scooter.hue] || THEME_DOT.blue}`} aria-hidden />
              {t('home.modelTheme')}: {scooter.hue}
            </span>
          ) : null}
          <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
            {t('home.yoursFrom')}
          </span>
          <SalePriceStack quote={priceQuote} size="sm" align="start" className="mt-2" caption={false} />
          <span className="mt-auto pt-3 text-xs font-semibold text-brand-700">
            {range ? `${range} km · ` : ''}
            {t('card.emiFrom', { amount: formatINR(emi) })}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * Horizontal price board. Cheapest payable price first, with up to three
 * honest labels (lowest price, best rupee save, most km per rupee).
 * The row drifts on its own and pauses while someone is reading or swiping.
 */
export function HomeModelPrices({ scooters = [] }) {
  const { t } = useLocale();
  const { quote, offers } = useSaleOffers();
  const { settings } = useFinance();
  const { photos } = useSitePhotos();
  const reduce = useReducedMotion();
  const [pack, setPack] = useState('standard');
  const scroller = useRef(null);
  const holds = useRef(new Set());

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
      reduce={!!reduce}
      scroller={scroller}
      holds={holds}
      cards={cards}
    />
  );
}

function ModelRow({ title, pack, onPack, standardLabel, lithiumLabel, reduce, scroller, holds, cards }) {
  const touchTimer = useRef(0);
  useEffect(() => {
    if (reduce) return undefined;
    const el = scroller.current;
    if (!el) return undefined;
    let frame = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(32, now - last);
      last = now;
      const track = el.firstElementChild;
      const first = track?.firstElementChild;
      if (first && holds.current.size === 0 && !document.hidden) {
        const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
        const loopAt = first.offsetWidth + gap;
        if (el.scrollWidth > el.clientWidth + 8) {
          el.scrollLeft += (DRIFT_PX_PER_SEC * dt) / 1000;
          if (el.scrollLeft >= loopAt) el.scrollLeft -= loopAt;
        }
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    const onHide = () => {
      if (document.hidden) holds.current.add('hidden');
      else holds.current.delete('hidden');
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(touchTimer.current);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [reduce, scroller, holds]);

  const hold = (name) => () => {
    holds.current.add(name);
  };
  const release = (name) => () => {
    holds.current.delete(name);
  };
  const pauseTouch = () => {
    window.clearTimeout(touchTimer.current);
    holds.current.add('touch');
  };
  const resumeTouch = () => {
    window.clearTimeout(touchTimer.current);
    touchTimer.current = window.setTimeout(() => holds.current.delete('touch'), 1400);
  };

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
      <div className="relative mt-8">
      <div
        ref={scroller}
        className="no-scrollbar flex overflow-x-auto"
        aria-label={title}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') hold('hover')();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') release('hover')();
        }}
        onPointerDown={pauseTouch}
        onPointerUp={resumeTouch}
        onPointerCancel={resumeTouch}
        onFocusCapture={hold('focus')}
        onBlurCapture={release('focus')}
      >
        <div className={`flex w-max gap-4 py-1 ${reduce ? 'pl-4 pr-4 sm:pl-6 sm:pr-6 lg:pl-8 lg:pr-8' : 'pl-4 sm:pl-6 lg:pl-8'}`}>
          <ul className="flex gap-4">{cards}</ul>
          {reduce ? null : (
            <ul className="flex gap-4" aria-hidden="true">
              {cards}
            </ul>
          )}
        </div>
      </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent sm:w-14" aria-hidden />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent sm:w-14" aria-hidden />
      </div>
    </section>
  );
}
