import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { SiteImage } from '@/components/common/SiteImage';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { HERO_IMAGE } from '@/lib/imageCdn';
import { EASE_OUT } from '@/lib/motion';
import { useLocale } from '@/context/LocaleContext';

/**
 * Full-bleed showroom hero — brand first, one line, one CTA.
 */
export function HeroCarousel({ heroImageUrl, fromPrice }) {
  const { site } = useSite();
  const { t } = useLocale();
  const { photos } = useSitePhotos();
  const reduce = useReducedMotion();
  const frame = useRef(null);
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start start', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.08]);
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;

  return (
    <section
      ref={frame}
      className="relative isolate -mt-[var(--header-offset)] flex min-h-[68dvh] flex-col overflow-hidden bg-[#071018] text-white sm:min-h-[74dvh] lg:min-h-[78dvh]"
      aria-label="Hero"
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
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,16,24,0.55)_0%,rgba(7,16,24,0.28)_38%,rgba(7,16,24,0.78)_100%)]"
        aria-hidden
      />

      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pb-10 pt-[calc(var(--header-offset)+1.25rem)] text-center sm:pb-14 sm:pt-[calc(var(--header-offset)+2rem)]">
        <motion.p
          className="font-display text-[2rem] font-semibold leading-[0.98] tracking-[-0.045em] text-white sm:text-5xl lg:text-6xl"
          initial={reduce ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_OUT }}
        >
          Biswajit <span className="text-[#B7E06A]">Power Hub</span>
        </motion.p>

        <motion.h1
          className="mt-3 max-w-2xl text-lg font-semibold leading-snug text-white sm:mt-4 sm:text-2xl"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: EASE_OUT }}
        >
          {t('home.h1')}
        </motion.h1>

        <motion.p
          className="mt-3 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium uppercase tracking-[0.12em] text-white/80 sm:text-sm"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22, ease: EASE_OUT }}
        >
          <span>{site.tagline}</span>
          {fromPrice ? (
            <span className="rounded-full border border-[#d9f99d]/35 bg-[#d9f99d]/15 px-3 py-1.5 font-bold tracking-normal text-[#e5ffb2] shadow-[0_8px_30px_rgba(185,230,98,0.15)]">
              {t('home.fromPrice', { price: fromPrice })}
            </span>
          ) : null}
        </motion.p>

        <motion.div
          className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:mt-6"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.32, ease: EASE_OUT }}
        >
          <Link
            to="/test-ride-berhampore"
            className="inline-flex items-center gap-3 rounded-full bg-go py-2.5 pl-6 pr-2 text-xs font-bold uppercase tracking-[0.14em] text-[#142006] transition duration-300 hover:scale-[1.03]"
          >
            {t('cta.bookRide')}
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink">
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
          <Link
            to="/scooters"
            className="inline-flex items-center rounded-full border border-white/30 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white transition hover:bg-white/10"
          >
            {t('home.ourModels')}
          </Link>
        </motion.div>
      </div>
      <span className="sr-only">{alt}</span>
    </section>
  );
}
