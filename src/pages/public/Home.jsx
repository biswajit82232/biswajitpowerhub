import { useMemo } from 'react';
import { SEO } from '@/components/common/SEO';
import { HeroCarousel } from '@/components/sections/HeroCarousel';
import { HomeGrab } from '@/components/sections/HomeGrab';
import { HomeModelPrices } from '@/components/sections/HomeModelPrices';
import { HomeOwnership } from '@/components/sections/HomeOwnership';
import { HomeShowroom } from '@/components/sections/HomeShowroom';
import { GoogleReviewsWidget } from '@/components/sections/GoogleReviewsWidget';
import { DealerFaq } from '@/components/sections/DealerFaq';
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
import { buildSiteFaqs, catalogMinPrice } from '@/lib/catalogCopy';
import { lowestHomepageEmi } from '@/lib/finance';
import { formatINR } from '@/lib/utils';
import { SITE_FAQS } from '@/data/seoContent';
import { getHomepageHeroOffers } from '@/lib/offerValidity';

/**
 * Lean home: hero (admin showroom photo), trust hooks, models + colour themes
 * from inventory/admin photos, live offers, showroom gallery, FAQ.
 */
export default function Home() {
  const { site } = useSite();
  const { photos } = useSitePhotos();
  const { data: allScooters, loading: catalogLoading } = useAsync(() => getScooters(), []);
  const { settings: financeSettings, loading: financeLoading } = useFinance();
  const { offers: saleOffers } = useSaleOffers();
  const catalog = allScooters || [];
  const startingPrice = catalogMinPrice(allScooters || [], saleOffers);
  const fromPrice = startingPrice == null ? '' : formatINR(startingPrice);
  const startingEmi = lowestHomepageEmi(startingPrice, financeSettings);
  const estimateTenure = startingEmi?.tenureMonths;
  const calculatorSettings = useMemo(() => estimateTenure == null ? financeSettings : {
    ...financeSettings,
    defaultTenure: estimateTenure,
  }, [financeSettings, estimateTenure]);
  const faqs = buildSiteFaqs(site.faqs?.length ? site.faqs : SITE_FAQS, catalog, saleOffers);

  const heroSrc = photos?.hero?.url || financeSettings?.heroImageUrl || photos?.gallery?.find((photo) => photo?.url)?.url || null;
  const heroPreload = heroSrc ? heroImageSources(heroSrc) : null;
  const heroOffers = getHomepageHeroOffers(saleOffers);

  const homeSchemas = useMemo(() => {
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

  return (
    <>
      <SEO
        title="Best Electric Scooter Dealer Berhampore | Biswajit Power Hub"
        path="/"
        description={`Biswajit Power Hub — electric scooters in Berhampore, Murshidabad. Book a test ride at Chunakhali.${fromPrice ? ` Models from ${fromPrice}.` : ''}`}
        jsonLd={homeSchemas}
        titleTemplate={false}
        preloadImage={heroPreload?.href}
        preloadImageSrcSet={heroPreload?.srcSet}
        preloadImageSizes={heroPreload?.sizes}
      />

      <div className="powerhub-home">
        <HeroCarousel
          heroImageUrl={heroSrc}
          fromPrice={fromPrice}
          pricePending={catalogLoading}
          emiPending={financeLoading}
          startingEmi={startingEmi}
          calculatorPrice={startingPrice}
          calculatorSettings={calculatorSettings}
          offers={heroOffers}
        />
        <HomeGrab />
        <HomeModelPrices scooters={catalog} loading={catalogLoading} />
        <HomeOwnership />
        <GoogleReviewsWidget />
        <HomeShowroom />
        <DealerFaq faqs={faqs} showSketch />
      </div>
    </>
  );
}
