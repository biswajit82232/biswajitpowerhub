import { MessageCircle, Phone } from 'lucide-react';
import { SiteImage } from '@/components/common/SiteImage';
import Button from '@/components/ui/Button';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSite } from '@/context/SiteSettingsContext';
import { telUrl, whatsappUrl } from '@/config/site';
import { HERO_IMAGE } from '@/lib/imageCdn';
import { trackEvent, EVENT } from '@/lib/tracking';
import { useLocale } from '@/context/LocaleContext';

/**
 * Full-height showroom hero. The photo sits behind a dark field so the
 * heading and price stay readable, and the panel still looks finished
 * when the showroom photo has not loaded.
 */
export function HeroCarousel({ heroImageUrl, fromPrice }) {
  const { site } = useSite();
  const { t } = useLocale();
  const { photos } = useSitePhotos();
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;

  return (
    <section className="relative isolate overflow-hidden bg-ink text-white" aria-label="Hero">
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
      ) : null}
      <div
        className="absolute inset-0 bg-[radial-gradient(1200px_circle_at_80%_20%,rgba(231,201,138,0.16),transparent_42%),linear-gradient(100deg,#0C1220_0%,rgba(12,18,32,0.92)_42%,rgba(12,18,32,0.55)_100%)]"
        aria-hidden
      />
      <div className="container-px relative flex min-h-[78vh] flex-col justify-end pb-14 pt-16 sm:pb-20">
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-gold">
          Chunakhali · Berhampore
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-medium leading-[1.05] tracking-tight text-white sm:text-6xl">
          {t('home.h1')}
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-white/75 sm:text-lg">{site.tagline}</p>
        {fromPrice ? (
          <p className="mt-8 font-display text-4xl font-medium tracking-tight text-white sm:text-5xl">
            <span className="mr-3 align-middle text-sm font-medium uppercase tracking-[0.18em] text-gold">
              {t('home.fromLabel')}
            </span>
            {fromPrice}
          </p>
        ) : null}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button
            href={telUrl(undefined, site)}
            target="_self"
            variant="dealerPrimary"
            icon={Phone}
            className="min-h-12"
            onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'hero' })}
          >
            {t('cta.call')}
          </Button>
          <Button
            href={whatsappUrl(undefined, site)}
            variant="whatsapp"
            icon={MessageCircle}
            className="min-h-12"
            onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'hero' })}
          >
            {t('cta.whatsapp')}
          </Button>
        </div>
      </div>
      <span className="sr-only">{alt}</span>
    </section>
  );
}
