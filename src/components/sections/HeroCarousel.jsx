import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { SiteImage } from '@/components/common/SiteImage';
import { AnimatedCounter } from '@/components/common/AnimatedCounter';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { HERO_IMAGE } from '@/lib/imageCdn';
import { EASE_OUT } from '@/lib/motion';
import { useLocale } from '@/context/LocaleContext';

/**
 * Full-bleed night hero. The heading rises word by word, and the photo
 * scales slightly as the page scrolls.
 */
export function HeroCarousel({ heroImageUrl, fromPrice, rangeKm }) {
  const { site } = useSite();
  const { t } = useLocale();
  const { photos } = useSitePhotos();
  const reduce = useReducedMotion();
  const frame = useRef(null);
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start start', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.12]);
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;
  const words = t('home.h1').split(' ');

  return (
    <section className="-mt-[var(--header-offset)] px-2 pt-2 sm:px-3" aria-label="Hero">
      <div
        ref={frame}
        className="relative isolate flex min-h-[34rem] flex-col overflow-hidden rounded-[28px] bg-[#071018] text-white sm:min-h-[100dvh]"
      >
        <motion.div className="absolute inset-0" style={{ scale }}>
          {src ? (
            <SiteImage
              src={src}
              alt=""
              width={HERO_IMAGE.baseWidth}
              height={HERO_IMAGE.baseHeight}
              loading="eager"
              fetchPriority="high"
              optimize
              quality={HERO_IMAGE.quality}
              srcSetWidths={HERO_IMAGE.widths}
              sizes="100vw"
              className="absolute inset-0 h-full w-full"
              imgClassName="h-full w-full object-cover object-center"
            />
          ) : (
            <div
              className="absolute inset-0 bg-[radial-gradient(900px_circle_at_70%_20%,rgba(129,192,50,0.18),transparent_42%),linear-gradient(180deg,#10233f_0%,#071018_55%,#05080e_100%)]"
              aria-hidden
            />
          )}
        </motion.div>
        <div
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,16,24,0.35)_0%,rgba(7,16,24,0.2)_40%,rgba(7,16,24,0.72)_100%)]"
          aria-hidden
        />
        <div className="relative flex flex-1 flex-col items-center justify-center px-5 pb-6 pt-24 text-center sm:pb-44 sm:pt-28">
          <h1 className="max-w-5xl font-display text-[1.7rem] font-normal leading-[1.08] tracking-tight text-white sm:text-6xl sm:leading-[1.02] lg:text-7xl">
            {words.map((word, index) => (
              <motion.span
                key={`${word}-${index}`}
                className="inline-block whitespace-pre"
                initial={reduce ? false : { y: 26, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.55, delay: reduce ? 0 : 0.06 * index, ease: EASE_OUT }}
              >
                {index < words.length - 1 ? `${word} ` : word}
              </motion.span>
            ))}
          </h1>
          <motion.p
            className="mt-4 max-w-xl text-sm text-white/80 sm:text-base"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.35, ease: EASE_OUT }}
          >
            {site.tagline}
          </motion.p>
          {fromPrice ? (
            <motion.p
              className="mt-3 text-sm font-medium text-white/70"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.45, ease: EASE_OUT }}
            >
              {t('home.fromPrice', { price: fromPrice })}
            </motion.p>
          ) : null}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.55, ease: EASE_OUT }}
          >
            <Link
              to="/test-ride-berhampore"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-go py-2 pl-6 pr-2 text-xs font-bold uppercase tracking-[0.14em] text-[#142006] transition duration-300 hover:scale-[1.03]"
            >
              {t('cta.bookRide')}
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink">
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>
          </motion.div>
        </div>
        {rangeKm ? (
          <motion.div
            className="relative mx-4 mb-4 max-w-[16rem] rounded-[22px] border border-white/15 bg-black/45 p-3 text-white backdrop-blur-md sm:absolute sm:bottom-6 sm:left-6 sm:mx-0 sm:mb-0 sm:max-w-[220px] sm:p-4"
            initial={reduce ? false : { opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.7, ease: EASE_OUT }}
          >
            <p className="font-display text-3xl font-normal leading-none tracking-tight sm:text-4xl">
              <AnimatedCounter value={rangeKm} suffix=" km" />
            </p>
            <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/70">
              {t('home.rangeCaption')}
            </p>
            <Link
              to="/scooters"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-ink"
            >
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              {t('home.ourModels')}
            </Link>
          </motion.div>
        ) : null}
        <span className="sr-only">{alt}</span>
      </div>
    </section>
  );
}
