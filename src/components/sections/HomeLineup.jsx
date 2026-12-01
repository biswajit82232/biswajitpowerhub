import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { riseProps } from '@/lib/motion';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { GOOGLE_REVIEWS } from '@/data/googleReviews';

const ROLES = [
  { id: 'single-light', n: '01', label: 'home.lineCity' },
  { id: 'double-light', n: '02', label: 'home.lineDay' },
  { id: 'activa', n: '03', label: 'home.lineRange' },
  { id: 'zoom', n: '04', label: 'home.lineOffice' },
];

function Marquee({ children, label }) {
  const reduce = useReducedMotion();
  return (
    <div className="reviews-marquee-wrap mt-8" aria-label={label}>
      <div className={reduce ? 'flex gap-3 overflow-x-auto pb-2' : 'bph-marquee flex w-max'}>
        <div className="flex gap-3 pr-3">{children}</div>
        {reduce ? null : (
          <div className="flex gap-3 pr-3" aria-hidden="true">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export function HomeLineup({ scooters = [] }) {
  const { t } = useLocale();
  if (!scooters.length) return null;
  const featured = scooters.find((scooter) => scooter.id === 'zoom') || scooters[0];
  const roles = ROLES.map((role) => ({ ...role, scooter: scooters.find((scooter) => scooter.id === role.id) })).filter((role) => role.scooter);

  return (
    <section className="overflow-hidden bg-white py-16 sm:py-24" aria-labelledby="lineup-heading">
      <div className="container-px">
        <motion.p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3F6B12]" {...riseProps()}>
          {t('home.lineKicker')}
        </motion.p>
        <motion.h2 id="lineup-heading" className="dealer-section-title mt-3 max-w-xl" {...riseProps(0.05)}>
          {t('home.lineTitle')}
        </motion.h2>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-3xl font-normal tracking-tight text-ink">{featured.name}</p>
            <p className="mt-1 max-w-md text-sm text-body">{featured.tagline}</p>
          </div>
          <Link to="/scooters" className="text-sm font-semibold text-ink underline-offset-4 hover:underline">
            {t('home.lineAll')}
          </Link>
        </div>
      </div>

      <Marquee label={t('home.lineKicker')}>
        {scooters.map((scooter) => (
          <Link
            key={scooter.id}
            to={`/scooters/${scooter.id}`}
            className="inline-flex shrink-0 items-center rounded-full bg-[#F3F4F1] px-5 py-3 text-sm font-medium text-ink hover:bg-ink hover:text-white"
          >
            {scooter.name}
          </Link>
        ))}
      </Marquee>

      <div className="container-px">
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((role) => (
            <li key={role.id}>
              <Link to={`/scooters/${role.scooter.id}`} className="block rounded-[24px] bg-[#F6F7F4] p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">#{role.n}</p>
                <p className="mt-2 font-display text-2xl font-normal tracking-tight text-ink">{t(role.label)}</p>
                <p className="mt-1 text-sm text-body">{role.scooter.name}</p>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-2xl text-sm text-muted">{t('home.lineNote', { n: scooters.length })}</p>
      </div>
    </section>
  );
}

function ReviewCard({ review }) {
  return (
    <blockquote className="flex w-[min(22rem,78vw)] shrink-0 flex-col rounded-[28px] bg-[#F6F7F4] p-6">
      <p className="text-base leading-relaxed text-ink">“{review.text}”</p>
      <footer className="mt-5">
        <p className="text-sm font-semibold text-ink">{review.name}</p>
        <p className="text-xs text-muted">Google · {review.date}</p>
      </footer>
    </blockquote>
  );
}

export function HomeOwnerStories() {
  const { t } = useLocale();
  const { site } = useSite();
  const maps = site.maps?.link;

  return (
    <section className="overflow-hidden bg-[#F3F4F1] py-16 sm:py-24" aria-labelledby="stories-heading">
      <div className="container-px">
        <motion.h2 id="stories-heading" className="dealer-section-title" {...riseProps()}>
          {t('home.ownersTitle')}
        </motion.h2>
        <p className="mt-3 max-w-xl text-base text-body">{t('home.ownersHint')}</p>
      </div>
      <Marquee label={t('home.ownersTitle')}>
        {GOOGLE_REVIEWS.map((review) => (
          <ReviewCard key={review.name} review={review} />
        ))}
      </Marquee>
      <div className="container-px">
        <p className="mt-6 max-w-2xl text-xs leading-relaxed text-muted">
          {t('home.ownersNote')}{' '}
          {maps ? (
            <a href={maps} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline-offset-2 hover:underline">
              {t('home.ownersGoogle')}
            </a>
          ) : null}
        </p>
      </div>
    </section>
  );
}
