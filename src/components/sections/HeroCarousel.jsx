import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SiteImage } from '@/components/common/SiteImage';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { HERO_IMAGE } from '@/lib/imageCdn';
import { useLocale } from '@/context/LocaleContext';

/**
 * Full-bleed night hero inside a rounded frame. The showroom photo sits
 * behind the heading when one is uploaded; otherwise the frame stays a
 * finished night panel.
 */
export function HeroCarousel({ heroImageUrl, fromPrice, rangeKm }) {
  const { site } = useSite();
  const { t } = useLocale();
  const { photos } = useSitePhotos();
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;

  return (
    <section className="-mt-[var(--header-offset)] px-2 pt-2 sm:px-3" aria-label="Hero">
      <div className="relative isolate flex min-h-[100dvh] flex-col overflow-hidden rounded-[28px] bg-[#071018] text-white">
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
        <div
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,16,24,0.35)_0%,rgba(7,16,24,0.2)_40%,rgba(7,16,24,0.72)_100%)]"
          aria-hidden
        />
        <div className="relative flex flex-1 flex-col items-center justify-center px-5 pb-40 pt-28 text-center sm:pb-44">
          <h1 className="max-w-5xl font-display text-[2.4rem] font-normal leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-7xl">
            {t('home.h1')}
          </h1>
          <p className="mt-4 max-w-xl text-sm text-white/80 sm:text-base">{site.tagline}</p>
          {fromPrice ? (
            <p className="mt-3 text-sm font-medium text-white/70">{t('home.fromPrice', { price: fromPrice })}</p>
          ) : null}
          <Link
            to="/test-ride-berhampore"
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-go py-2 pl-6 pr-2 text-xs font-bold uppercase tracking-[0.14em] text-[#142006]"
          >
            {t('cta.bookRide')}
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink">
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
        </div>
        {rangeKm ? (
          <div className="absolute bottom-4 left-4 max-w-[220px] rounded-[22px] border border-white/15 bg-black/45 p-4 text-white backdrop-blur-md sm:bottom-6 sm:left-6">
            <p className="font-display text-4xl font-normal leading-none tracking-tight">{rangeKm} km</p>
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
          </div>
        ) : null}
        <span className="sr-only">{alt}</span>
      </div>
    </section>
  );
}
