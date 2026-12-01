import { useMemo } from 'react';
import { SEO } from '@/components/common/SEO';
import { HeroCarousel } from '@/components/sections/HeroCarousel';
import { PromotionalOffers } from '@/components/sections/PromotionalOffers';
import { HomeModelPrices } from '@/components/sections/HomeModelPrices';
import { HomeStats, HomeHighlights, HomeActions, ScooterFinder, HomeStories, HomeClose } from '@/components/sections/HomeBands';
import { HomeSavings } from '@/components/sections/HomeSavings';
import { HomeLineup, HomeOwnerStories } from '@/components/sections/HomeLineup';
import { HomeTalk } from '@/components/sections/HomeTalk';
import { LocateUs } from '@/components/sections/LocateUs';
import { DealerFaq } from '@/components/sections/DealerFaq';
import { Link } from 'react-router-dom';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { useFinance } from '@/context/FinanceSettingsContext';
import { useSite } from '@/context/SiteSettingsContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { SITE_URL, siteSameAs } from '@/config/site';
import { heroImageSources } from '@/lib/imageCdn';
import {
  openingHoursSchema,
  postalAddressSchema,
  breadcrumbList,
  faqPageSchema,
} from '@/lib/schemaHelpers';
import { SCOOTERS } from '@/data/scooters';
import { buildSiteFaqs, formatCatalogFromPrice } from '@/lib/catalogCopy';
import { SITE_FAQS } from '@/data/seoContent';
import { useLocale } from '@/context/LocaleContext';

export default function Home() {
  const { t } = useLocale();
  const { site } = useSite();
  const { photos } = useSitePhotos();
  const { data: allScooters } = useAsync(() => getScooters(), []);
  const { settings: financeSettings } = useFinance();
  const { offers: saleOffers } = useSaleOffers();
  const catalog = allScooters?.length ? allScooters : SCOOTERS;
  const fromPrice = formatCatalogFromPrice(catalog, saleOffers);
  const rangeKm = useMemo(() => {
    let max = 0;
    for (const scooter of catalog) {
      for (const variant of scooter.variants || []) {
        const km = Number(variant.range);
        if (km > max) max = km;
      }
    }
    return max;
  }, [catalog]);
  const faqs = useMemo(
    () => buildSiteFaqs(site.faqs?.length ? site.faqs : SITE_FAQS, catalog, saleOffers),
    [site.faqs, catalog, saleOffers],
  );

  const heroSrc = photos?.hero?.url || financeSettings?.heroImageUrl || null;
  const heroPreload = heroSrc ? heroImageSources(heroSrc) : null;

  const homeSchemas = useMemo(() => {
    // Homepage LocalBusiness is NAP + hours only. Nested Review + AggregateRating
    // here (and again after React hydrates prerendered JSON-LD) made Google report
    // "Review has multiple aggregate ratings". Product Offers on the homepage also
    // triggered Merchant listings checks we cannot pass (no online checkout/shipping).
    // Reviews live on /community; product Offers live on /scooters/:id.
    return [
      breadcrumbList([{ name: 'Home', path: '/' }]),
      {
        '@context': 'https://schema.org',
        '@type': ['LocalBusiness', 'MotorcycleDealer', 'Store', 'AutoDealer'],
        '@id': `${SITE_URL}/#dealership`,
        name: site.name,
        url: SITE_URL,
        logo: `${SITE_URL}/logo-512.png`,
        image: [`${SITE_URL}/logo-512.png`, `${SITE_URL}/og-image.png`],
        description: site.description,
        telephone: `+91${site.phones[0]}`,
        priceRange: '₹₹',
        address: postalAddressSchema(site.address),
        geo: {
          '@type': 'GeoCoordinates',
          latitude: site.geo.latitude,
          longitude: site.geo.longitude,
        },
        hasMap: site.maps?.link,
        openingHoursSpecification: openingHoursSchema(site.hoursPerDay),
        sameAs: siteSameAs(site),
        slogan: site.tagline,
        areaServed: [
          'Berhampore',
          'Cossimbazar',
          'Murshidabad',
          'Lalbagh',
          'Jiaganj',
          'Azimganj',
          'Raninagar',
          'Beldanga',
          'Nabagram',
          'Hariharpara',
          'Chaltia',
          'Gora Bazar',
          'Daulatabad',
          'Domkal',
          'Lalgola',
          'Kandi',
          'Bhagawangola',
          'West Bengal',
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: site.name,
        url: SITE_URL,
        logo: `${SITE_URL}/logo-512.png`,
        sameAs: siteSameAs(site),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: site.name,
        url: SITE_URL,
      },
      ...(faqs.length ? [faqPageSchema(faqs)] : []),
    ];
  }, [site, faqs]);

  const modelGrid = useMemo(() => catalog, [catalog]);

  return (
    <>
      <SEO
        title="Best Electric Scooter Dealer Berhampore | Biswajit Power Hub"
        path="/"
        description={`Biswajit Power Hub — best electric scooters in Berhampore, Murshidabad. No licence.${fromPrice ? ` From ${fromPrice}.` : ''} Call 096355 05436 for test ride at Chunakhali.`}
        jsonLd={homeSchemas}
        titleTemplate={false}
        preloadImage={heroPreload?.href}
        preloadImageSrcSet={heroPreload?.srcSet}
        preloadImageSizes={heroPreload?.sizes}
      />

      <HeroCarousel heroImageUrl={financeSettings?.heroImageUrl} fromPrice={fromPrice} rangeKm={rangeKm} />
      <HomeStats models={modelGrid.length} rangeKm={rangeKm} />
      <HomeModelPrices scooters={modelGrid} />
      <HomeHighlights rangeKm={rangeKm} />
      <HomeActions />
      <ScooterFinder scooters={modelGrid} />
      <PromotionalOffers compact />
      <HomeStories />
      <HomeSavings scooters={modelGrid} />
      <HomeLineup scooters={modelGrid} />
      <HomeOwnerStories />
      <LocateUs />
      <DealerFaq faqs={faqs} />
      <HomeTalk scooters={modelGrid} />
      <HomeClose />
      <section className="bg-surface-alt">
        <div className="container-px flex flex-col items-start gap-2 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-body">{t('home.communityLine')}</p>
          <Link to="/community" className="text-sm font-semibold text-navy underline-offset-2 hover:underline">
            {t('home.communityLink')}
          </Link>
        </div>
      </section>
    </>
  );
}
