import { ExchangeLink } from '@/components/common/ExchangeLink';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { PromotionalOffers } from '@/components/sections/PromotionalOffers';
import { ShowroomPriceBoard } from '@/components/offers/ShowroomPriceBoard';
import { LocateUs } from '@/components/sections/LocateUs';
import { ShowroomCtaRow } from '@/components/seo/SeoLandingLayout';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { useLocale } from '@/context/LocaleContext';

export default function Offers() {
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
        <div className="w-full">
          <ShowroomCtaRow from="offers-page" />
        </div>
      </DealerPageHero>

      <div className="container-px flex justify-center py-3"><ExchangeLink /></div>

      <PromotionalOffers showEmpty />
      <ShowroomPriceBoard />
      <LocateUs />
    </>
  );
}
