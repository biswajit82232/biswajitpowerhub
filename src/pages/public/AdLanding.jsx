import { Phone, MessageCircle, Navigation, Check } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import Button from '@/components/ui/Button';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { SITE_URL, whatsappUrl, telUrl, formatPhoneDisplay } from '@/config/site';
import { showroomPhones } from '@/lib/showroomPhones';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { formatCatalogFromPrice } from '@/lib/catalogCopy';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { OfferSpotlight } from '@/components/offers/OfferSpotlight';

/**
 * Bare Google Ads landing — noindex, no main nav, conversion-first.
 */
export default function AdLanding() {
  const { site } = useSite();
  const { t } = useLocale();
  const phones = showroomPhones(site.phones);
  const maps = site.maps.link;
  const perks = (site.perks || []).slice(0, 3);
  const { data: scooters } = useAsync(() => getScooters(), []);
  const { offers: saleOffers } = useSaleOffers();
  const fromPrice = formatCatalogFromPrice(scooters || [], saleOffers);

  return (
    <div className="relative min-h-screen bg-white text-body">
      <SEO
        title="Low-Speed Electric Scooters in Berhampore — Test Ride"
        description={`Low-speed electric scooters in Berhampore. Test ride at ${site.name}, Chunakhali. See showroom contact options.`}
        path="/ad-landing"
        noindex
        titleTemplate={false}
      />

      <div className="absolute right-4 top-4 z-10">
        <LanguageToggle compact />
      </div>

      <main className="relative mx-auto max-w-lg px-4 pb-16 pt-10 sm:pt-14">
        <p className="text-center text-xs font-bold tracking-tight text-brand-500">
          {site.name} · Chunakhali
        </p>
        <h1 className="mt-3 text-center font-display text-3xl font-normal leading-tight tracking-tight text-ink sm:text-4xl">
          {t('ad.h1')}
        </h1>
        <p className="mt-3 text-center text-sm leading-relaxed text-body">
          {t('ad.sub', {
            from: fromPrice ? `From ${fromPrice}. ` : '',
            line: site.address.line,
            city: site.address.city,
          })}
        </p>

        {saleOffers?.length ? (
          <div className="mt-6">
            <OfferSpotlight offers={saleOffers} layout="grid" />
          </div>
        ) : null}

        <div className="mt-8 flex flex-col gap-3">
          {phones.map((phone, index) => (
            <Button
              key={phone}
              href={telUrl(phone, site)}
              target="_self"
              variant={index === 0 ? 'dealerPrimary' : 'dealerSecondary'}
              size="lg"
              icon={Phone}
              fullWidth
              onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'ad-landing' })}
            >
              {t('cta.call')}: {formatPhoneDisplay(phone)}
            </Button>
          ))}
          <Button
            href={whatsappUrl('Hi, I saw your ad — I want a test ride', site)}
            variant="whatsapp"
            size="lg"
            icon={MessageCircle}
            fullWidth
            className="!rounded-dealer"
            onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'ad-landing' })}
          >
            {t('cta.whatsapp')}
          </Button>
          <Button
            href={maps}
            variant="dealerSecondary"
            size="lg"
            icon={Navigation}
            fullWidth
            onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: 'ad-landing' })}
          >
            {t('cta.map')}
          </Button>
        </div>

        <img
          src={`${SITE_URL}/og-image.png`}
          alt={`${site.name} showroom at Chunakhali Bus Stand Berhampore Murshidabad`}
          width={800}
          height={420}
          className="mx-auto mt-8 block h-auto w-full max-w-xl rounded-lg border border-line object-contain"
          loading="lazy"
        />

        <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm font-medium text-ink">
          {perks.map((p) => (
            <span key={p.id || p.title} className="inline-flex items-center gap-1.5 border border-line bg-white px-3 py-2">
              <Check className="h-4 w-4 text-brand-500" />
              {p.title}
            </span>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          {site.address.full}
        </p>
        <p className="mt-2 text-center text-sm font-medium text-ink">
          {site.name}
        </p>
      </main>
    </div>
  );
}
