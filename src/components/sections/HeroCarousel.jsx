import { ArrowDownRight, ArrowUpRight, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SiteImage } from '@/components/common/SiteImage';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { HERO_IMAGE } from '@/lib/imageCdn';
import { useLocale } from '@/context/LocaleContext';
import { OfferSpotlight } from '@/components/offers/OfferSpotlight';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { usePublicOffers } from '@/hooks/usePublicOffers';
import { hasOfferDiscount, offerMotionLabel } from '@/lib/offerPresentation';
import { formatINR } from '@/lib/utils';

/** Editorial showroom opener: real owner media, clear actions, compact height. */
export function HeroCarousel({ heroImageUrl, fromPrice, startingEmi, offers = [] }) {
  const { site } = useSite();
  const { t, locale } = useLocale();
  const headline = site.tagline;
  const typeHeadline = typeof headline === 'string' && headline.trim().toLowerCase() === 'powering every ride';
  const { photos } = useSitePhotos();
  const { offers: publishedOffers } = useSaleOffers();
  const current = usePublicOffers(publishedOffers);
  const highlights = current.filter((offer) => offers.some((entry) => String(entry.id) === String(offer.id))).slice(0, 1);
  const [pauseMotion, setPauseMotion] = useState(false);
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;

  return (
    <section className="showroom-hero" aria-label="Hero">
      <div className="showroom-hero-copy">
        <p className="showroom-hero-brand">
          Biswajit <span>Power Hub</span>
        </p>
        <h1 className="showroom-hero-title" aria-label={typeHeadline ? headline : undefined}>
          {typeHeadline ? (
            <span aria-hidden="true">
              {[...headline.trim()].map((character, index) => character === ' ' ? ' ' : (
                <span key={index} className="home-hero-typed-char" style={{ '--bph-type-index': index }}>
                  {character}
                </span>
              ))}
            </span>
          ) : headline}
        </h1>
        <p className="showroom-hero-tagline">{t('home.h1')}</p>
        <div className="w-full min-w-0 text-center">
          {fromPrice ? (
            <div
              className="mx-auto mt-4 grid w-full max-w-xs place-items-center gap-0.5 rounded-2xl border border-sky-200 bg-gradient-to-br from-white to-sky-50 px-3 pb-3 pt-2.5 text-center shadow-sm sm:mt-5 sm:px-4"
              data-home-starting-price
            >
              <span className="text-xs font-semibold leading-snug text-sky-900 sm:text-sm">
                {locale === 'bn' ? 'শুরুর দাম' : 'Starting from'}
              </span>
              <strong className="max-w-full break-words font-display text-[clamp(2.2rem,10.5vw,3.55rem)] font-extrabold leading-[1.1] tracking-tight text-sky-950 tabular-nums">
                {fromPrice}
              </strong>
              <div className="mt-1 w-full border-t border-sky-200 pt-2 text-sky-950">
                {startingEmi ? (
                  <div data-home-emi>
                    <p className="text-base font-bold leading-tight sm:text-lg">
                      {t('home.emiFrom', { amount: formatINR(startingEmi.emi) })}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-sky-900">
                      {t('home.emiTerms', {
                        down: formatINR(startingEmi.downPayment),
                        months: startingEmi.tenureMonths,
                        rate: startingEmi.annualRate,
                      })}
                    </p>
                  </div>
                ) : null}
                <Link to="/finance#emi-calculator" className="inline-flex min-h-7 items-center rounded-sm px-1 text-xs font-semibold text-sky-900 underline decoration-sky-700/60 underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-800">
                  {t('home.emiCalculator')}
                </Link>
                {startingEmi ? <p className="text-[11px] leading-snug text-sky-900">{t('home.emiApproval')}</p> : null}
              </div>
            </div>
          ) : null}
          <div className="showroom-hero-actions !justify-center">
            <Link to="/test-ride-berhampore" className="showroom-hero-primary">
              {t('cta.bookRide')} <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/scooters" className="showroom-hero-secondary">
              {t('home.ourModels')} <ArrowDownRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/contact" className="showroom-hero-secondary">
              {t('nav.contact')} <MapPin size={16} aria-hidden="true" />
            </Link>
          </div>
          <span className="showroom-hero-location">{site.address?.line || 'Chunakhali Bus Stand'} · Berhampore</span>
        </div>
      </div>

      <div className={src ? "showroom-hero-media has-photo" : "showroom-hero-media"}>
        {src ? (
          <SiteImage
            key={src}
            src={src}
            alt={alt}
            width={HERO_IMAGE.baseWidth}
            height={HERO_IMAGE.baseHeight}
            loading="eager"
            fetchPriority="high"
            optimize
            quality={HERO_IMAGE.quality}
            srcSetWidths={HERO_IMAGE.widths}
            sizes={HERO_IMAGE.sizes}
            preserveRatio
            className="showroom-hero-image"
          />
        ) : (
          <div className="showroom-hero-fallback" role="img" aria-label={site.name}>
            <span className="showroom-hero-fallback-mark">BPH</span>
            <span>{site.name}</span>
            <small>{site.tagline}</small>
          </div>
        )}
        {!current.length && <span className="showroom-hero-photo-note">Chunakhali · Berhampore</span>}
      </div>

      {current.length > 0 && (
        <div className="showroom-hero-offers lg:!left-auto lg:!w-80" aria-label={t('offers.title')} data-offer-motion={pauseMotion ? 'paused' : undefined}>
          {highlights.length > 0 && <OfferSpotlight offers={highlights} layout="row" includeSales />}
          <div className="mt-1 flex flex-wrap items-center justify-end gap-x-2">
            {highlights.some(hasOfferDiscount) && (
              <button
                type="button"
                aria-pressed={pauseMotion}
                onClick={() => setPauseMotion((paused) => !paused)}
                className="min-h-11 rounded-full bg-white px-2.5 text-[11px] font-semibold text-heading motion-reduce:hidden forced-colors:hidden"
              >
                {offerMotionLabel(locale)}
              </button>
            )}
            <Link to="/offers#offers" className="inline-flex min-h-11 items-center rounded-full bg-white px-3 text-xs font-semibold text-heading ring-1 ring-inset ring-line">
              {t('off.onEveryPage')} ({current.length})
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
