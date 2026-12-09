import { ExchangeLink } from '@/components/common/ExchangeLink';
import { useMemo } from 'react';
import { SEO } from '@/components/common/SEO';
import { ExploreRange } from '@/components/sections/ExploreRange';
import { DealerFaq } from '@/components/sections/DealerFaq';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { breadcrumbList, faqPageSchema, SCOOTER_FAQS } from '@/lib/schemaHelpers';
import { useLocale } from '@/context/LocaleContext';

export default function Scooters() {
  const { t } = useLocale();
  const { data: scooters, loading } = useAsync(() => getScooters(), []);
  const list = useMemo(() => scooters || [], [scooters]);

  const scootersJsonLd = useMemo(() => {
    const SEO_MODELS = [
      { id: 'activa', name: 'Activa Electric Scooter' },
      { id: 'zoom', name: 'Zoom Electric Scooter' },
      { id: 'single-light', name: 'Single Light Electric Scooter' },
      { id: 'double-light', name: 'Double Light Electric Scooter' },
    ];
    return [
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: 'Scooters', path: '/scooters' },
      ]),
      faqPageSchema(SCOOTER_FAQS),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Electric Scooters at Biswajit Power Hub',
        itemListElement: list.filter((s) => s.publishedCatalog || SEO_MODELS.some((known) => known.id === s.id)).map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${s.name} Electric Scooter`,
          url: `https://biswajitpowerhub.in/scooters/${s.id}`,
        })),
      },
    ];
  }, [list]);

  return (
    <>
      <SEO
        title="Electric Scooters in Berhampore | Activa, Zoom & More"
        description="Compare all low-speed electric scooters at Biswajit Power Hub. Confirm licence and registration requirements for your model. Test rides available at Chunakhali, Berhampore."
        path="/scooters"
        jsonLd={scootersJsonLd}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow={t('page.product')}
        title={t('page.scootersH1')}
        subtitle={t('page.scootersSub')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.scooters') }]}
      />

      <div className="container-px flex justify-center py-3"><ExchangeLink /></div>

      <ExploreRange scooters={list} loading={loading} title={t('home.allModels')} />
      <DealerFaq faqs={SCOOTER_FAQS} />
    </>
  );
}
