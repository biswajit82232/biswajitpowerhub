import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Phone, MessageCircle } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { telUrl, whatsappUrl } from '@/config/site';
import { trackEvent, EVENT } from '@/lib/tracking';
import { getServiceAreaNames } from '@/data/locations';
import { riseProps } from '@/lib/motion';

const ACTIONS = [
  { to: '/test-ride-berhampore', title: 'cta.bookRide', body: 'home.actRideD' },
  { to: '/compare', title: 'home.actCompare', body: 'home.actCompareD' },
  { to: '/finance', title: 'home.actFinance', body: 'home.actFinanceD' },
  { to: '/service', title: 'home.actService', body: 'home.actServiceD' },
  { to: '/offers', title: 'home.actOffers', body: 'home.actOffersD' },
];

export function HomeStats({ models, rangeKm }) {
  const { t } = useLocale();
  const towns = getServiceAreaNames().length;
  const items = [
    { value: String(models || 0), label: t('home.statsModels') },
    { value: rangeKm ? `${rangeKm} km` : '—', label: t('home.statsRange') },
    { value: t('home.statsDaysValue'), label: t('home.statsDays') },
    { value: String(towns), label: t('home.statsTowns') },
  ];
  return (
    <section className="bg-white" aria-label={t('home.statsModels')}>
      <ul className="container-px grid grid-cols-2 gap-8 py-12 sm:grid-cols-4 sm:py-16">
        {items.map((item, index) => (
          <motion.li key={item.label} {...riseProps(index * 0.06)}>
            <p className="font-display text-4xl font-normal tracking-tight text-ink sm:text-5xl">{item.value}</p>
            <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{item.label}</p>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

export function HomeHighlights({ rangeKm }) {
  const { t } = useLocale();
  const cards = [
    { k: t('home.hiQuietK'), body: t('home.hiQuiet'), to: '/scooters' },
    { k: t('home.hiRangeK'), body: t('home.hiRange', { km: rangeKm || 120 }), to: '/scooters/zoom' },
    { k: t('home.hiCostK'), body: t('home.hiCost'), to: '/finance' },
    { k: t('home.hiChargeK'), body: t('home.hiCharge'), to: '/scooters' },
    { k: t('home.hiSupportK'), body: t('home.hiSupport'), to: '/contact' },
  ];
  return (
    <section className="bg-[#F3F4F1] py-16 sm:py-20" aria-labelledby="highlights-heading">
      <div className="container-px">
        <motion.h2 id="highlights-heading" className="dealer-section-title" {...riseProps()}>
          {t('home.highlights')}
        </motion.h2>
        <ul className="mt-8 flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory">
          {cards.map((card, index) => (
            <motion.li key={card.k} className="w-[min(28rem,86vw)] shrink-0 snap-start" {...riseProps(index * 0.06)}>
              <Link to={card.to} className="flex h-full min-h-[16rem] flex-col justify-end rounded-[28px] bg-white p-7 ring-1 ring-black/5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3F6B12]">{card.k}</p>
                <p className="mt-3 font-display text-2xl font-normal leading-snug tracking-tight text-ink">{card.body}</p>
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeActions() {
  const { t } = useLocale();
  return (
    <section className="bg-white py-8 sm:py-10" aria-label={t('cta.bookRide')}>
      <ul className="container-px grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ACTIONS.map((item, index) => (
          <motion.li key={item.to} {...riseProps(index * 0.05)}>
            <Link to={item.to} className="block h-full rounded-[22px] bg-[#F6F7F4] p-5 transition duration-300 hover:-translate-y-1">
              <p className="font-display text-lg font-normal tracking-tight text-ink">{t(item.title)}</p>
              <p className="mt-1 text-sm text-muted">{t(item.body)}</p>
            </Link>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

const FIND_STEPS = [
  {
    key: 'distance',
    q: 'home.findQ1',
    options: [
      { id: 'short', label: 'home.findA1a' },
      { id: 'mid', label: 'home.findA1b' },
      { id: 'long', label: 'home.findA1c' },
    ],
  },
  {
    key: 'budget',
    q: 'home.findQ2',
    options: [
      { id: 'low', label: 'home.findA2a' },
      { id: 'mid', label: 'home.findA2b' },
      { id: 'any', label: 'home.findA2c' },
    ],
  },
  {
    key: 'battery',
    q: 'home.findQ3',
    options: [
      { id: 'standard', label: 'home.findA3a' },
      { id: 'lithium', label: 'home.findA3b' },
      { id: 'unsure', label: 'home.findA3c' },
    ],
  },
];

function recommend(scooters, answers) {
  const byId = Object.fromEntries(scooters.map((scooter) => [scooter.id, scooter]));
  if (answers.distance === 'long' || answers.battery === 'lithium') {
    return byId.zoom || byId.activa || scooters[0];
  }
  if (answers.budget === 'low' || answers.distance === 'short') {
    return byId['single-light'] || scooters[0];
  }
  if (answers.budget === 'mid') return byId['double-light'] || byId.activa || scooters[0];
  return byId.activa || scooters[0];
}

export function ScooterFinder({ scooters = [] }) {
  const { t } = useLocale();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const done = step >= FIND_STEPS.length;
  const current = FIND_STEPS[step];
  const pick = done ? recommend(scooters, answers) : null;

  function choose(id) {
    const next = { ...answers, [current.key]: id };
    setAnswers(next);
    setStep((value) => value + 1);
  }

  return (
    <section className="bg-[#F3F4F1] py-16 sm:py-24" aria-labelledby="finder-heading">
      <div className="container-px">
        <motion.h2 id="finder-heading" className="dealer-section-title text-center" {...riseProps()}>
          {t('home.findTitle')}
        </motion.h2>
        <div className="mx-auto mt-10 grid max-w-5xl gap-4 lg:grid-cols-2">
          <div className="rounded-[28px] bg-white p-6 ring-1 ring-black/5 sm:p-8">
            {done && pick ? (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3F6B12]">{t('home.findKicker')}</p>
                <p className="mt-3 font-display text-3xl font-normal tracking-tight text-ink">
                  {t('home.findResult', { name: pick.name })}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-body">{t('home.findResultD')}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to={`/scooters/${pick.id}`} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">
                    {t('home.findOpen')}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    className="rounded-full px-4 py-3 text-sm font-semibold text-ink"
                    onClick={() => {
                      setStep(0);
                      setAnswers({});
                    }}
                  >
                    {t('home.findAgain')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs font-medium text-muted">
                  <span>{t('home.findKicker')}</span>
                  <span>
                    {step + 1} / {FIND_STEPS.length}
                  </span>
                </div>
                <p className="mt-4 font-display text-2xl font-normal tracking-tight text-ink sm:text-3xl">{t(current.q)}</p>
                <div className="mt-6 space-y-3">
                  {current.options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => choose(option.id)}
                      className="flex w-full items-center rounded-full border border-line px-5 py-3 text-left text-sm font-medium text-ink transition hover:border-ink"
                    >
                      {t(option.label)}
                    </button>
                  ))}
                </div>
                {step > 0 ? (
                  <button type="button" className="mt-4 text-sm font-semibold text-muted" onClick={() => setStep((value) => value - 1)}>
                    {t('home.findBack')}
                  </button>
                ) : null}
              </>
            )}
          </div>
          <div className="flex min-h-[18rem] flex-col justify-between rounded-[28px] bg-[#F4F1E9] p-8">
            <p className="font-display text-6xl font-normal leading-none tracking-tight text-ink">
              {String(Math.min(step + 1, FIND_STEPS.length)).padStart(2, '0')}
              <span className="text-3xl text-muted"> / {String(FIND_STEPS.length).padStart(2, '0')}</span>
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-body">{t('home.findResultD')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeStories() {
  const { t } = useLocale();
  const stories = [
    { title: t('home.storyQuiet'), body: t('home.storyQuietD') },
    { title: t('home.storyBattery'), body: t('home.storyBatteryD') },
  ];
  return (
    <section className="bg-white py-16 sm:py-20" aria-labelledby="story-heading">
      <div className="container-px">
        <motion.h2 id="story-heading" className="dealer-section-title" {...riseProps()}>
          {t('home.storyTitle')}
        </motion.h2>
        <ul className="mt-8 grid gap-4 lg:grid-cols-2">
          {stories.map((story, index) => (
            <motion.li key={story.title} className="rounded-[28px] bg-[#F6F7F4] p-8" {...riseProps(index * 0.08)}>
              <h3 className="font-display text-3xl font-normal tracking-tight text-ink">{story.title}</h3>
              <p className="mt-3 max-w-md text-base leading-relaxed text-body">{story.body}</p>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeClose() {
  const { t } = useLocale();
  const { site } = useSite();
  return (
    <section className="px-2 pb-4 sm:px-3" aria-labelledby="close-heading">
      <div className="container-px rounded-[28px] bg-[#121417] px-6 py-16 text-white sm:px-10 sm:py-20">
        <motion.h2 id="close-heading" className="font-display text-4xl font-normal tracking-tight text-white sm:text-6xl" {...riseProps()}>
          {t('home.closeTitle')}
        </motion.h2>
        <p className="mt-4 max-w-xl text-base text-white/75">{t('home.closeSub')}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href={telUrl(undefined, site)}
            onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'home_close' })}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-ink"
          >
            <Phone className="h-4 w-4" />
            {t('cta.call')}
          </a>
          <a
            href={whatsappUrl(undefined, site)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'home_close' })}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0d8043] px-6 text-sm font-semibold text-white"
          >
            <MessageCircle className="h-4 w-4" />
            {t('cta.whatsapp')}
          </a>
        </div>
      </div>
    </section>
  );
}
