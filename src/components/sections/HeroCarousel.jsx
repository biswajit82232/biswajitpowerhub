import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { SiteImage } from '@/components/common/SiteImage';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { HERO_IMAGE } from '@/lib/imageCdn';
import { EASE_OUT } from '@/lib/motion';
import { useLocale } from '@/context/LocaleContext';
import { OfferSpotlight } from '@/components/offers/OfferSpotlight';

/** Editorial showroom opener: real owner media, clear actions, compact height. */
export function HeroCarousel({ heroImageUrl, fromPrice, offers = [] }) {
  const { site } = useSite();
  const { t } = useLocale();
  const { photos } = useSitePhotos();
  const reduce = useReducedMotion();
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;

  return (
    <section className="showroom-hero" aria-label="Hero">
      <div className="showroom-hero-copy">
        <motion.p
          className="showroom-hero-brand"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
        >
          Biswajit <span>Power Hub</span>
        </motion.p>
        <motion.h1
          className="showroom-hero-title"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.06, ease: EASE_OUT }}
        >
          {site.tagline}
        </motion.h1>
        <p className="showroom-hero-tagline">{t('home.h1')}</p>
        {fromPrice ? (
          <p className="showroom-hero-price">
            {t('home.fromPrice', { price: fromPrice })}
          </p>
        ) : null}
        <div className="showroom-hero-actions">
          <Link to="/test-ride-berhampore" className="showroom-hero-primary">
            {t('cta.bookRide')} <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <Link to="/scooters" className="showroom-hero-secondary">
            {t('home.ourModels')} <ArrowDownRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <span className="showroom-hero-location">{site.address?.line || 'Chunakhali Bus Stand'} · Berhampore</span>
      </div>

      <div className="showroom-hero-media">
        {src ? (
          <SiteImage
            src={src}
            alt={alt}
            width={HERO_IMAGE.baseWidth}
            height={HERO_IMAGE.baseHeight}
            loading="eager"
            fetchPriority="high"
            optimize
            quality={HERO_IMAGE.quality}
            srcSetWidths={HERO_IMAGE.widths}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="absolute inset-0 h-full w-full"
            imgClassName="h-full w-full object-cover"
          />
        ) : (
          <div className="showroom-hero-fallback" role="img" aria-label={site.name}>
            <span className="showroom-hero-fallback-mark">BPH</span>
            <span>{site.name}</span>
            <small>{site.tagline}</small>
          </div>
        )}
        {!offers.length && <span className="showroom-hero-photo-note">Chunakhali · Berhampore</span>}
      </div>

      {offers.length > 0 && (
        <div className="showroom-hero-offers" aria-label={t('offers.title')}>
          <OfferSpotlight offers={offers} layout="row" includeSales />
        </div>
      )}
    </section>
  );
}
