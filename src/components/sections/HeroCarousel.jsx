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
 * One showroom photo, the page heading, the starting price, and two actions.
 * Later gallery frames stay off the first paint.
 */
export function HeroCarousel({ heroImageUrl, fromPrice }) {
  const { site } = useSite();
  const { t } = useLocale();
  const { photos } = useSitePhotos();
  const src = photos?.hero?.url || heroImageUrl || null;
  const alt = photos?.hero?.alt || `${site.name} electric scooter showroom at Chunakhali Bus Stand, Berhampore`;

  return (
    <section className="border-b border-line bg-white" aria-label="Hero">
      <div className="container-px grid items-center gap-6 py-6 sm:py-10 lg:grid-cols-2 lg:gap-12 lg:py-14">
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
          sizes={HERO_IMAGE.sizes}
          className="aspect-[4/3] w-full rounded-lg bg-surface-alt lg:order-2"
          imgClassName="object-cover object-center"
          placeholderLabel="Showroom photos coming soon — visit us at Chunakhali Bus Stand"
        />
        <div className="lg:order-1">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl lg:text-[2.5rem] lg:leading-tight">
            {t('home.h1')}
          </h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-body">{site.tagline}</p>
          {fromPrice ? (
            <p className="mt-4 font-display text-2xl font-extrabold tracking-tight text-navy">
              {t('home.fromPrice', { price: fromPrice })}
            </p>
          ) : null}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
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
      </div>
    </section>
  );
}
