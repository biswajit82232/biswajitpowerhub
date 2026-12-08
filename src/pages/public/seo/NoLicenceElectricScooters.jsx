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
  BEST_FOR_BY_ID,
  buildSiteFaqs,
  formatCatalogFromPrice,
} from '@/lib/catalogCopy';
import { formatINR } from '@/lib/utils';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { quoteStartingPrice } from '@/lib/salePrice';
import { getVerifiedStartingPrice } from '@/lib/verifiedPricing';

export default function NoLicenceElectricScooters() {
  const path = '/no-licence-electric-scooters-west-bengal';
  const { data: scooters } = useAsync(() => getScooters(), []);
  const list = useMemo(() => scooters || [], [scooters]);
  const models = useMemo(
    () => list.filter((s) => s.noLicence === true && s.noRegistration === true),
    [list],
  );
  const { offers: saleOffers } = useSaleOffers();
  const fromPrice = formatCatalogFromPrice(models, saleOffers);
  // Rebuild priced FAQ answers when shared battery settings hydrate.
  const faqs = buildSiteFaqs(SITE_FAQS, list, saleOffers);

  const jsonLd = useMemo(
    () => [
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: 'No Licence Electric Scooters West Bengal', path },
      ]),
      faqPageSchema(faqs),
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'No Licence Electric Scooters in West Bengal (2026)',
        url: `${SITE_URL}${path}`,
      },
    ],
    [faqs],
  );

  return (
    <SeoLandingLayout
      title="No Licence Electric Scooters in West Bengal (2026) Guide"
      description="Learn what to check about licence and registration before choosing a low-speed electric scooter in West Bengal. Biswajit Power Hub, Berhampore."
      path={path}
      h1="No Licence Electric Scooters in West Bengal (2026) — Complete Guide"
      intro="Yes — you can legally ride certain low-speed electric scooters in West Bengal without a driving licence or RTO registration. Here is how it works at Biswajit Power Hub, Berhampore, Murshidabad."
      breadcrumbs={[
        { name: 'Home', to: '/' },
        { name: 'No Licence Electric Scooters' },
      ]}
      jsonLd={jsonLd}
      faqs={faqs}
    >
      <h2>Do You Need a Licence for Electric Scooters?</h2>
      <p>
        Licence and registration requirements depend on the exact model and its documentation.
        A quoted maximum speed is not enough to establish an exemption. Ask for the documents
        for the model you plan to buy before riding it on public roads.
      </p>

      <h2>Check Licence and Registration by Model</h2>
      {models.length ? (
        <>
          <p>Models listed with both exemptions{fromPrice ? `, from ${fromPrice}` : ''}. Confirm the exact unit with the showroom.</p>
          <ul>
            {models.map((s) => {
              const price = getVerifiedStartingPrice(s);
              return (
                <li key={s.id}>
                  <Link to={`/scooters/${s.id}`}>{s.name}</Link>
                  {' — '}{BEST_FOR_BY_ID[s.id] || s.tagline || 'Daily rides'}
                  {' · '}{price == null ? 'Ask for current price' : `from ${formatINR(quoteStartingPrice(s, saleOffers).sale)}`}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p>No current models are listed here as exempt. <Link to="/scooters">Browse the current catalogue</Link> and ask us to check the requirements for the exact model.</p>
      )}

      <p>
        Want to compare how the scooters ride? Book a free{' '}
        <Link to="/test-ride-berhampore">test ride in Berhampore</Link> at Chunakhali Bus Stand —{' '}
        {DEFAULT_HOURS_SUMMARY_SHORT.toLowerCase()}. Compare also our{' '}
        <Link to="/best-electric-scooters-berhampore">best electric scooters in Berhampore</Link> guide
        and <Link to="/low-budget-electric-scooters-berhampore">low budget options</Link>. Call 096355 05436
        for stock.
      </p>
    </SeoLandingLayout>
  );
}
