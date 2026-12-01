import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { riseProps } from '@/lib/motion';
import { SEO } from '@/components/common/SEO';
import { ExploreRange } from '@/components/sections/ExploreRange';
import { DealerFaq } from '@/components/sections/DealerFaq';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { breadcrumbList, faqPageSchema, SCOOTER_FAQS } from '@/lib/schemaHelpers';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SCOOTERS } from '@/data/scooters';
import { useLocale } from '@/context/LocaleContext';

export default function Scooters() {
  const { t } = useLocale();
  const { data: scooters, loading } = useAsync(() => getScooters(), []);
  const list = scooters?.length ? scooters : SCOOTERS;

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
        itemListElement: SEO_MODELS.map((s, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: s.name,
          url: `https://biswajitpowerhub.in/scooters/${s.id}`,
        })),
      },
    ];
  }, []);

  return (
    <>
      <SEO
        title="Electric Scooters in Berhampore | Activa, Zoom & More"
        description="Compare all low-speed electric scooters at Biswajit Power Hub. No licence required. Test rides available at Chunakhali, Berhampore."
        path="/scooters"
        jsonLd={scootersJsonLd}
        titleTemplate={false}
      />

      <section className="-mt-[var(--header-offset)] px-2 pt-2 sm:px-3">
        <div className="container-px rounded-[28px] bg-[#121417] pb-8 pt-16 text-white sm:py-20">
          <Breadcrumbs
            items={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.scooters') }]}
            className="text-white/60 [&_a]:text-white/70 [&_a:hover]:text-white"
          />
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.22em] text-go">{t('page.product')}</p>
          <motion.h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-white sm:text-6xl" {...riseProps(0.05)}>
            {t('page.scootersH1')}
          </motion.h1>
          <motion.p className="mt-4 max-w-xl text-base text-white/70" {...riseProps(0.12)}>
            {t('page.scootersSub')}
          </motion.p>
        </div>
      </section>

      <ExploreRange scooters={list} loading={loading} title={t('home.allModels')} />
      <DealerFaq faqs={SCOOTER_FAQS} />
    </>
  );
}
