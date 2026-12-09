import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { SiteImage } from '@/components/common/SiteImage';
import { LoadingRegion } from '@/components/ui/Loading';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { HERO_IMAGE } from '@/lib/imageCdn';
import { useLocale } from '@/context/LocaleContext';
import { OfferSpotlight } from '@/components/offers/OfferSpotlight';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { usePublicOffers } from '@/hooks/usePublicOffers';
import { hasOfferDiscount, offerMotionLabel } from '@/lib/offerPresentation';
import { formatINR } from '@/lib/utils';
import { EXCHANGE_PATH, exchangeCopy } from '@/data/exchangePage';
import { HomeSketchArrow, HomeSketchCircle, HomeSketchLine } from './HomeSketch';
import './showroomHero.css';

const HomeEmiCalculator = lazy(() => import('@/features/emi/EMICalculator')
  .then((module) => ({ default: module.EMICalculator })));

function typedLetters(text, offset = 0) {
  return [...text].map((character, index) => character === ' ' ? ' ' : (
    <span key={index} className="home-hero-typed-char" style={{ '--bph-type-index': index + offset }}>
      {character}
    </span>
  ));
}

/** Editorial showroom opener: real owner media, clear actions, compact height. */
export function HeroCarousel({ heroImageUrl, fromPrice, pricePending = false, emiPending = false, startingEmi, calculatorPrice, calculatorSettings, offers = [] }) {
  const { site } = useSite();
  const { t, locale } = useLocale();
  const exchange = exchangeCopy(locale);
  const headline = site.tagline;
  const tagline = typeof headline === 'string' ? headline.trim() : '';
  const typeHeadline = tagline.toLowerCase() === 'powering every ride';
  const accentStart = typeHeadline ? tagline.indexOf(' ') + 1 : 0;
  const { photos } = useSitePhotos();
  const { offers: publishedOffers } = useSaleOffers();
  const current = usePublicOffers(publishedOffers);
  const highlights = current.filter((offer) => offers.some((entry) => String(entry.id) === String(offer.id))).slice(0, 1);
  const [pauseMotion, setPauseMotion] = useState(false);
  const [calculatorOpened, setCalculatorOpened] = useState(false);
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;

  return (
    <section className="showroom-hero clean-showroom-hero" aria-label="Hero">
      <div className="showroom-hero-copy">
        <h1 className="showroom-hero-title" aria-label={typeHeadline ? headline : undefined}>
          {typeHeadline ? (
            <span aria-hidden="true">
              {typedLetters(tagline.slice(0, accentStart))}
              <span className="home-sketch-emphasis">
                {typedLetters(tagline.slice(accentStart), accentStart)}
                <HomeSketchLine className="home-sketch-line-hero" />
              </span>
            </span>
          ) : headline}
        </h1>
        <p className="showroom-hero-tagline">{t('home.h1')}</p>

        {fromPrice ? (
          <div className={`clean-hero-price${startingEmi || emiPending ? ' clean-hero-price-with-finance' : ''}`} data-home-starting-price>
            <div className={`clean-hero-price-metrics${startingEmi || emiPending ? ' has-emi' : ''}`}>
              <div className="clean-hero-cash">
                <span>{locale === 'bn' ? 'শুরুর দাম' : 'Starting from'}</span>
                <strong><span className="home-sketch-encircled">{fromPrice}<HomeSketchCircle /></span></strong>
              </div>
              {startingEmi ? (
                <div className="clean-hero-monthly" data-home-emi>
                  <span>{t('home.emiEstimateLabel')}</span>
                  <strong>{t('home.emiMonthlyAmount', { amount: formatINR(startingEmi.emi) })}</strong>
                  <small>{t('home.emiDownPayment', { down: formatINR(startingEmi.downPayment) })}</small>
                </div>
              ) : emiPending ? (
                <div className="clean-hero-monthly space-y-1.5">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-2 w-full" />
                </div>
              ) : null}
            </div>
            <div className="clean-hero-price-detail">
              {startingEmi && calculatorPrice > 0 ? (
                <details className="w-full" onToggle={(event) => {
                  if (event.currentTarget.open) setCalculatorOpened(true);
                }}>
                  <summary className="mx-auto flex min-h-11 w-fit cursor-pointer items-center gap-1.5 font-bold text-[#155c72] underline underline-offset-4">
                    {t('home.emiCalculator')}<span aria-hidden="true">⌄</span>
                  </summary>
                  {calculatorOpened && (
                    <div className="mt-2 min-w-0 text-start">
                      <Suspense fallback={<LoadingRegion label={t('home.emiCalculatorLoading')} className="p-3"><Skeleton className="h-20 w-full" /></LoadingRegion>}>
                        <HomeEmiCalculator price={calculatorPrice} settings={calculatorSettings} />
                      </Suspense>
                    </div>
                  )}
                </details>
              ) : (
                <Link to="/finance#emi-calculator">{t('home.emiCalculator')}</Link>
              )}
            </div>
          </div>
        ) : pricePending ? (
          <LoadingRegion label={locale === 'bn' ? 'দাম লোড হচ্ছে…' : 'Loading showroom prices'} className="clean-hero-price clean-hero-price-with-finance">
            <div className="grid grid-cols-2 gap-3 px-2 pt-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
            <Skeleton className="mx-auto mt-2 h-2 w-2/5" />
          </LoadingRegion>
        ) : null}

        <nav className="showroom-hero-actions" aria-label={t('nav.showroom')}>
          <Link to="/test-ride-berhampore" className="showroom-hero-primary">
            {t('cta.testRideShort')} <HomeSketchArrow />
          </Link>
          <Link to="/scooters" className="showroom-hero-secondary">{t('home.ourModels')}</Link>
          <Link to="/contact" className="showroom-hero-secondary">{t('nav.contact')}</Link>
        </nav>
        <Link to={EXCHANGE_PATH} className="showroom-exchange-link">
          <span className="showroom-exchange-copy">
            <span className="showroom-exchange-kicker">{exchange.label}</span>
            <span className="showroom-exchange-heading">{exchange.lead} <span className="home-sketch-encircled">{exchange.accent}<HomeSketchCircle /></span><HomeSketchArrow /></span>
            <span className="showroom-exchange-note">{exchange.heroNote}</span>
          </span>
        </Link>
      </div>

      <div className="clean-hero-visual">
        <div className={src ? 'showroom-hero-media has-photo' : 'showroom-hero-media'}>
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
            </div>
          )}
        </div>

        {current.length > 0 && (
          <div className="showroom-hero-offers" aria-label={t('offers.title')} data-offer-motion={pauseMotion ? 'paused' : undefined}>
            {highlights.length > 0 && <OfferSpotlight offers={highlights} layout="row" includeSales />}
            {((current.length > highlights.length) || highlights.some(hasOfferDiscount)) && (
              <div className="clean-hero-offer-actions">
                {highlights.some(hasOfferDiscount) && (
                  <button
                    type="button"
                    aria-pressed={pauseMotion}
                    onClick={() => setPauseMotion((paused) => !paused)}
                    className="motion-reduce:hidden forced-colors:hidden"
                  >
                    {offerMotionLabel(locale)}
                  </button>
                )}
                {current.length > highlights.length && (
                  <Link to="/offers#offers">{t('off.onEveryPage')} ({current.length})</Link>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
