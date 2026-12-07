import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { PromotionalOffers } from '@/components/sections/PromotionalOffers';
import { ShowroomPriceBoard } from '@/components/offers/ShowroomPriceBoard';
import { LocateUs } from '@/components/sections/LocateUs';
import Button from '@/components/ui/Button';
import { telUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { useLocale } from '@/context/LocaleContext';

export default function Offers() {
  const { site } = useSite();
  const { t } = useLocale();
  const jsonLd = breadcrumbList([
    { name: 'Home', path: '/' },
    { name: 'Offers', path: '/offers' },
  ]);

  return (
    <>
      <SEO
        title="Offers & Promotions | Biswajit Power Hub Berhampore"
        description="Current offers and deals on electric scooters at Biswajit Power Hub, Chunakhali, Berhampore."
        path="/offers"
        jsonLd={[jsonLd]}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow={t('off.eyebrow')}
        title={t('off.h1')}
        subtitle={t('off.sub')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('footer.offers') }]}
      >
        <Button
          href={telUrl(undefined, site)}
          target="_self"
          variant="dealerPrimary"
          className="mt-6"
          onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'offers-page' })}
        >
          {t('off.call')}
        </Button>
      </DealerPageHero>

      <ShowroomPriceBoard />
      <PromotionalOffers showEmpty />
      <LocateUs />
    </>
  );
}
