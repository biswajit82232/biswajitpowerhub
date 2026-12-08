import { MapPin, Phone, MessageCircle, ShieldCheck, Wrench, BatteryCharging } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { Section } from '@/components/common/Section';
import { Reveal } from '@/components/common/Reveal';
import Button from '@/components/ui/Button';
import { SiteImage } from '@/components/common/SiteImage';
import { SITE, SITE_URL, whatsappUrl, telUrl, formatPhoneDisplay, siteSameAs } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { breadcrumbList, postalAddressSchema, openingHoursSchema } from '@/lib/schemaHelpers';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { trackEvent, EVENT } from '@/lib/tracking';
import { safeMapsEmbedUrl } from '@/lib/mapsEmbed';
import { useMemo } from 'react';
import { useLocale } from '@/context/LocaleContext';

const PERK_ICONS = [Wrench, ShieldCheck, BatteryCharging];

export default function About() {
  const { site } = useSite();
  const { t } = useLocale();
  const { photos } = useSitePhotos();
  const aboutPhoto = photos?.about?.url || photos?.gallery?.[0]?.url || photos?.hero?.url || null;
  const mapEmbed = safeMapsEmbedUrl(site.maps?.embed);
  const mapLink = site.maps?.link || SITE.maps.link;
  const perks = site.perks?.length ? site.perks : [];

  const jsonLd = useMemo(
    () => [
      breadcrumbList([
        { name: 'Home', path: '/' },
        { name: 'About', path: '/about' },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': ['LocalBusiness', 'MotorcycleDealer', 'Store'],
        '@id': `${SITE_URL}/#dealership`,
        name: site.name,
        url: `${SITE_URL}/about`,
        logo: `${SITE_URL}/logo-512.png`,
        image: `${SITE_URL}/logo-512.png`,
        description: site.description,
        telephone: `+91${site.phones[0]}`,
        address: postalAddressSchema(site.address),
        geo: {
          '@type': 'GeoCoordinates',
          latitude: site.geo.latitude,
          longitude: site.geo.longitude,
        },
        hasMap: site.maps?.link || SITE.maps.link,
        openingHoursSpecification: openingHoursSchema(site.hoursPerDay),
        sameAs: siteSameAs(site),
      },
    ],
    [site],
  );

  return (
    <>
      <SEO
        title="About Biswajit Power Hub — EV Dealer, Berhampore"
        description="Trusted electric scooter showroom in Berhampore, Murshidabad. No licence EVs, battery upgrades, test rides at Chunakhali Bus Stand."
        path="/about"
        jsonLd={jsonLd}
        titleTemplate={false}
      />

      <section aria-labelledby="about-title" className="relative isolate overflow-hidden bg-[#071018] text-white">
        <SiteImage
          src={aboutPhoto}
          alt={
            photos?.about?.alt ||
            'Biswajit Power Hub team at Chunakhali showroom Berhampore Murshidabad'
          }
          width={1280}
          height={640}
          loading="eager"
          preserveRatio
          srcSetWidths={[480, 768, 1280]}
          sizes="100vw"
          className="aspect-[2/1] min-h-[140px] w-full lg:absolute lg:inset-0 lg:h-full lg:!aspect-auto lg:min-h-0"
          imgClassName="!object-contain object-center lg:!object-cover"
          placeholderLabel="Team photo coming soon — meet us at the showroom"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden lg:block lg:bg-[linear-gradient(90deg,rgba(7,16,24,.98)_0%,rgba(7,16,24,.94)_46%,rgba(7,16,24,.28)_100%)]"
        />
        <div className="container-px relative pb-5 pt-3 sm:pb-7 sm:pt-4 lg:py-10">
          <div className="max-w-xl">
            <Breadcrumbs
              items={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.about') }]}
              className="mb-2.5 text-white/75 [&_a]:text-white/85 [&_a:hover]:text-white [&_[aria-current]]:text-white"
            />
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#c8ec82]">{t('about.eyebrow')}</p>
            <h1 id="about-title" className="mt-1.5 font-display text-3xl font-normal leading-tight tracking-tight text-white sm:text-5xl">
              {t('about.h1')}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              {t('about.heroSub')}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-white">
              <time dateTime="2025-11">{t('about.established')}</time>
              <span>{t('about.gstin')}: <bdi className="whitespace-nowrap font-mono">19AKFPH1283D1ZE</bdi></span>
            </div>
          </div>
        </div>
      </section>

      <Section tight>
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <div className="space-y-10 text-base leading-relaxed text-body [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-normal [&_h2]:tracking-tight [&_h2]:text-ink">
              <div>
                <h2>What to expect when you visit</h2>
                <p className="mt-4">
                  Walk into Chunakhali Bus Stand and you will meet a local team — not a call centre. We help
                  you compare Activa, Zoom, Single Light, and Double Light on the floor, explain no-licence
                  rules for West Bengal in plain language, and never rush a Murshidabad family into the wrong
                  battery pack. Sit on the seat, check under-seat storage, and take a free test ride on nearby
                  roads before you decide.
                </p>
                <p className="mt-4">
                  Prefer a local shop over an online-only seller? So do our customers. Same-day questions about
                  controllers, chargers, and servicing are answered in person. Bring a friend, ask about EMI
                  slabs, and leave with a clear price — including 3 free servicing and warranty coverage —
                  written down before you pay.
                </p>
              </div>

              <div>
                <h2>Our Story</h2>
                <p className="mt-4">
                  Our story begins in Berhampore, Murshidabad — where rising petrol costs and complicated
                  paperwork kept everyday families from switching to electric. Biswajit Power Hub opened at
                  Chunakhali Bus Stand to make clean, low-cost mobility practical: low-speed electric scooters
                  that need no driving licence and no RTO registration on eligible models. From day one we
                  focused on showroom honesty — sit on the scooter, take a free test ride, and leave with clear
                  EMI numbers instead of brochure pressure.
                </p>
                <p className="mt-4">
                  Since opening we have helped hundreds of local customers choose between Activa, Zoom, Single
                  Light, and Double Light, arrange financing, and upgrade batteries for extra range. Our
                  expertise is hands-on: walk-in servicing, genuine spare parts, and neighbours who already ride
                  home from Chunakhali.
                </p>
              </div>

              <div>
                <h2>Why We Started Biswajit Power Hub</h2>
                <p className="mt-4">
                  Murshidabad deserved a trusted electric scooter dealer who explains West Bengal no-licence
                  rules in plain language and stands behind every sale. Online-only sellers cannot feel seat
                  height with you or diagnose a controller the same afternoon. We built a showroom culture
                  around everyday affordability, low running cost with home charging, and after-sales
                  support you can actually visit.
                </p>
                <p className="mt-4">
                  <strong className="text-heading">Mission:</strong> Power every ride in Berhampore with
                  affordable, legal, low-running-cost electric scooters — backed by real showroom support in
                  Murshidabad. NAP: {site.address.full}.{' '}
                  {site.hours?.summaryShort || 'Open all days 9 AM–8:30 PM'}.
                </p>
              </div>
            </div>

            <div className="mt-12 grid gap-8 border-t border-line pt-10 sm:grid-cols-3">
              {perks.map((perk, i) => {
                const Icon = PERK_ICONS[i % PERK_ICONS.length];
                return (
                  <div key={perk.id || perk.title}>
                    <Icon className="h-5 w-5 text-brand-600" />
                    <h3 className="mt-3 font-display text-lg font-bold text-heading">{perk.title}</h3>
                    <p className="mt-1 text-sm text-muted">{perk.desc}</p>
                  </div>
                );
              })}
            </div>

            <section aria-labelledby="about-location" className="mt-10 border-t border-line pt-7">
              <h2 id="about-location" className="font-display text-2xl font-normal text-heading">{t('contact.findUs')}</h2>
              <ul className="mt-3 space-y-3 text-sm text-muted">
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <address className="not-italic">{site.address.full}</address>
                </li>
                <li className="flex gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <a
                    href={telUrl(undefined, site)}
                    onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'about' })}
                    className="font-medium text-heading transition hover:text-brand-600"
                  >
                    {formatPhoneDisplay(site.phones[0])}
                  </a>
                </li>
              </ul>
              {mapEmbed && (
                <iframe
                  src={mapEmbed}
                  title="Biswajit Power Hub location map — Chunakhali Bus Stand, Berhampore"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="mt-4 block h-48 w-full rounded-xl border border-line sm:h-64"
                  allowFullScreen
                />
              )}
              <a href={mapLink} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline underline-offset-4">
                {t('social.mapsCta')}
              </a>
            </section>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button to="/scooters" variant="dealerPrimary" className="min-h-12">
                {t('about.viewScooters')}
              </Button>
              <Button
                href={whatsappUrl(undefined, site)}
                variant="whatsapp"
                icon={MessageCircle}
                className="min-h-12 !rounded-dealer"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'about' })}
              >
                {t('cta.whatsappUs')}
              </Button>
              <Button to="/contact" variant="dealerSecondary" className="min-h-12">
                {t('about.contactMap')}
              </Button>
            </div>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
