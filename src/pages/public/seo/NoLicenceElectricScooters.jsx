import { LICENCE_GUIDE_DESCRIPTION, LICENCE_ANSWER_EN } from '@/lib/catalogLicence';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { SeoLandingLayout } from '@/components/seo/SeoLandingLayout';
import { SITE_FAQS } from '@/data/seoContent';
import { breadcrumbList, faqPageSchema } from '@/lib/schemaHelpers';
import { SITE_URL } from '@/config/site';
import { DEFAULT_HOURS_SUMMARY_SHORT } from '@/features/site/siteHours';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import {
  buildSiteFaqs,
} from '@/lib/catalogCopy';
import { useSaleOffers } from '@/context/SaleOffersContext';

export default function NoLicenceElectricScooters() {
  const path = '/no-licence-electric-scooters-west-bengal';
  const { data: scooters } = useAsync(() => getScooters(), []);
  const list = useMemo(() => scooters || [], [scooters]);
  const { offers: saleOffers } = useSaleOffers();
  // Rebuild priced FAQ answers when shared battery settings hydrate.
  const faqs = buildSiteFaqs(SITE_FAQS, list, saleOffers);

  const jsonLd = useMemo(
    () => [
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: 'Licence and Registration Guide', path },
      ]),
      faqPageSchema(faqs),
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Electric Scooter Licence & Registration Guide for West Bengal',
        url: `${SITE_URL}${path}`,
      },
    ],
    [faqs],
  );

  return (
    <SeoLandingLayout
      title="Electric Scooter Licence & Registration Guide for West Bengal"
      description={LICENCE_GUIDE_DESCRIPTION}
      path={path}
      h1="Electric Scooter Licence & Registration Guide for West Bengal"
      intro="What to verify before buying or riding a low-speed electric scooter in West Bengal."
      breadcrumbs={[
        { name: 'Home', to: '/' },
        { name: 'Licence and Registration Guide' },
      ]}
      jsonLd={jsonLd}
      faqs={faqs}
    >
      <h2>Do You Need a Licence for Electric Scooters?</h2>
      <p>{LICENCE_ANSWER_EN}</p>
      <h2>Check the exact model and configuration</h2>
      <p>
        Ask for the model-specific documents. Older listings or inventory labels are not proof of an exemption.{' '}
        <Link to="/scooters">Browse current scooters</Link>.
      </p>

      <p>
        Want to compare how the scooters ride? Book a free{' '}
        <Link to="/test-ride-berhampore">test ride in Berhampore</Link> at Chunakhali Bus Stand —{' '}
        {DEFAULT_HOURS_SUMMARY_SHORT.toLowerCase()}. Compare also our{' '}
        <Link to="/best-electric-scooters-berhampore">best electric scooters in Berhampore</Link> guide
        and <Link to="/low-budget-electric-scooters-berhampore">low budget options</Link>. Call the showroom
        for stock.
      </p>
    </SeoLandingLayout>
  );
}
