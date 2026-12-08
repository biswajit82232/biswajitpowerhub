import { useSite } from '@/context/SiteSettingsContext';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { ShowroomCtaRow } from '@/components/seo/SeoLandingLayout';
import { SERVICE_LOCATIONS } from '@/data/locations';
import { breadcrumbList, postalAddressSchema } from '@/lib/schemaHelpers';
import { SITE, SITE_URL, GBP_NAP } from '@/config/site';
import { useLocale } from '@/context/LocaleContext';

const path = '/areas-we-serve';

export default function AreasWeServe() {
  const { site, settingsVerified } = useSite();
  const { t } = useLocale();
  const jsonLd = useMemo(
    () => [
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: 'Areas We Serve', path },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Areas We Serve — Murshidabad Electric Scooters',
        url: `${SITE_URL}${path}`,
        description:
          'Towns across Murshidabad served by Biswajit Power Hub showroom in Berhampore.',
        about: {
          '@type': 'LocalBusiness',
          '@id': `${SITE_URL}/#dealership`,
          name: SITE.name,
          ...(settingsVerified && site.phones?.[0] ? { telephone: `+91${site.phones[0]}` } : {}),
          address: postalAddressSchema(SITE.address),
          areaServed: SERVICE_LOCATIONS.map((l) => ({
            '@type': 'City',
            name: l.name,
            containedInPlace: { '@type': 'AdministrativeArea', name: 'Murshidabad' },
          })),
        },
        hasPart: SERVICE_LOCATIONS.map((l) => ({
          '@type': 'WebPage',
          name: `Electric scooters for ${l.name}`,
          url: `${SITE_URL}${l.path}`,
        })),
      },
    ],
    [settingsVerified, site.phones],
  );

  return (
    <>
      <SEO
        title="Areas We Serve in Murshidabad | Biswajit Power Hub"
        description="Biswajit Power Hub serves Berhampore, Cossimbazar, Lalbagh, Jiaganj, Kandi, Domkal, Lalgola and more. Visit Chunakhali showroom. Call the showroom."
        path={path}
        jsonLd={jsonLd}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow="Murshidabad"
        title={t('page.areasH1')}
        subtitle={
          <>
            One showroom in Berhampore — customers from across Murshidabad. Free test rides at{' '}
            {GBP_NAP.address}. Looking for a dealer near you? Start with{' '}
            <Link to="/electric-scooter-near-me-berhampore" className="font-semibold text-brand-600 underline underline-offset-2">
              electric scooter near me Berhampore
            </Link>
            .
          </>
        }
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('page.areas') }]}
      >
        <div className="w-full">
          <ShowroomCtaRow from="areas-we-serve" />
        </div>
      </DealerPageHero>

      <div className="container-px py-10 sm:py-14">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_LOCATIONS.map((loc) => (
            <li key={loc.slug}>
              <Link
                to={loc.path}
                className="flex h-full flex-col gap-2 rounded-[24px] bg-[#F6F7F4] p-5 transition hover:bg-[#EEF1EA]"
              >
                <span className="flex items-center gap-2 font-display text-base font-normal tracking-tight text-ink">
                  <MapPin className="h-4 w-4 shrink-0 text-brand-600" />
                  {loc.name}
                </span>
                <span className="text-xs leading-snug text-muted">{loc.distanceHint}</span>
                <span className="mt-auto text-xs font-semibold text-brand-600">
                  Electric scooters for {loc.name} →
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-10 text-sm text-body">
          Showroom: <strong>{SITE.name}</strong> — {GBP_NAP.address}. Hours: {GBP_NAP.hoursSummary}.{' '}
          <Link to="/contact" className="font-semibold text-brand-600 hover:underline">
            Contact &amp; map
          </Link>
          .
        </p>
      </div>
    </>
  );
}
