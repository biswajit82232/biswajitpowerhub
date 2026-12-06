import { useEffect, useState } from 'react';
import { useParams, Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  BatteryCharging, Gauge, Timer, ShieldCheck, Cpu, Weight, Users, Palette,
  Check, MessageCircle, CalendarCheck, ChevronLeft, Sparkles, Phone,
} from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { Reveal } from '@/components/common/Reveal';
import { Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { RouteLoader } from '@/components/ui/Loading';
import { ScooterDetailsSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScooterGallery } from '@/features/scooters/ScooterGallery';
import { PremiumPerksStrip } from '@/components/sections/PremiumPerks';
import { EMICalculator } from '@/features/emi/EMICalculator';
import { TestRideForm } from '@/features/leads/TestRideForm';
import { VariantSelector } from '@/features/scooters/VariantSelector';
import { getScooterById, getScooters } from '@/features/scooters/scooterService';
import { getScooterInsights } from '@/features/analytics/popularityService';
import { useFinance } from '@/context/FinanceSettingsContext';
import { getAllValueBadges } from '@/lib/valueBadges';
import { useAsync } from '@/hooks/useAsync';
import { formatINR } from '@/lib/utils';
import { formatVariantNames, getScooterVariants, withVariant } from '@/lib/scooterVariants';
import { summarizePack } from '@/lib/batteryPack';
import { resolveLegacyScooterId } from '@/lib/legacyScooters';
import { STOCK_LABELS } from '@/data/scooters';
import { whatsappUrl, batteryUpgradeWhatsappMessage, telUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { scrollToTop } from '@/components/common/ScrollToTop';
import {
  breadcrumbList,
  buildScooterProductSchema,
  SCOOTER_SEO,
} from '@/lib/schemaHelpers';
import { buildModelSeo } from '@/lib/catalogCopy';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { getApprovedReviews } from '@/features/reviews/reviewService';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { SalePriceStack } from '@/components/common/SaleMark';

function Spec({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5 border-b border-line/80 py-2.5 sm:gap-3 sm:rounded-xl sm:border-0 sm:bg-[#F6F7F4] sm:px-3.5 sm:py-3.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F6F7F4] text-ink sm:mt-0 sm:h-9 sm:w-9 sm:bg-white">
        <Icon className="h-4 w-4 sm:h-[1.125rem] sm:w-[1.125rem]" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted sm:text-xs">{label}</p>
        <p className="break-words text-sm font-medium leading-snug text-ink">{value || '—'}</p>
      </div>
    </div>
  );
}

export default function ScooterDetails() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const legacy = resolveLegacyScooterId(id);

  if (legacy !== undefined) {
    if (legacy === null) return <Navigate to="/scooters" replace />;
    const variant = searchParams.get('variant') || legacy.variant;
    const q = variant ? `?variant=${variant}` : '';
    return <Navigate to={`/scooters/${legacy.id}${q}`} replace />;
  }

  return <ScooterDetailsPage id={id} initialVariantId={searchParams.get('variant')} />;
}

function ScooterDetailsPage({ id, initialVariantId }) {
  const { site } = useSite();
  const { t } = useLocale();
  const [, setSearchParams] = useSearchParams();
  const { data: scooter, loading } = useAsync(() => getScooterById(id), [id]);
  const { data: reviews } = useAsync(() => getApprovedReviews(), []);
  const { settings } = useFinance();
  const { offers: saleOffers, quote, isBestDeal } = useSaleOffers();
  const { data: insights } = useAsync(async () => {
    const all = await getScooters();
    return getScooterInsights(all);
  }, []);
  const [testRideOpen, setTestRideOpen] = useState(false);
  const [variantId, setVariantId] = useState(null);

  useEffect(() => {
    scrollToTop();
  }, [id]);

  useEffect(() => {
    if (scooter) {
      const variants = getScooterVariants(scooter);
      const preferred = initialVariantId && variants.some((v) => v.id === initialVariantId)
        ? initialVariantId
        : variants[0]?.id;
      setVariantId(preferred ?? null);
    }
  }, [scooter, initialVariantId]);

  const display = scooter ? withVariant(scooter, variantId) : null;
  const packNames = scooter ? formatVariantNames(scooter) : null;
  const packEnergy = display
    ? summarizePack(display.selectedVariant || display)
    : null;

  const handleVariantChange = (nextId) => {
    setVariantId(nextId);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextId) next.set('variant', nextId);
        else next.delete('variant');
        return next;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    if (scooter) trackEvent(EVENT.SCOOTER_VIEW, { scooterId: scooter.id, name: scooter.name });
  }, [scooter]);

  if (loading) {
    return (
      <RouteLoader label="Loading scooter">
        <ScooterDetailsSkeleton />
      </RouteLoader>
    );
  }
  if (!scooter || !display) {
    return (
      <div className="container-px py-20">
        <EmptyState
          title="Scooter not found"
          description="This model may have been removed."
          action={<Button to="/scooters" variant="dealerPrimary">Back to Scooters</Button>}
        />
      </div>
    );
  }

  const priceQuote = quote(display.price, scooter.id);
  const stock = STOCK_LABELS[scooter.stock] || STOCK_LABELS.in_stock;
  const valueBadges = getAllValueBadges(scooter.id, insights?.valueBadges);
  const popularityTags = [];
  if (insights?.popularWeekIds?.has?.(scooter.id)) popularityTags.push({ label: 'Trending this week', tone: 'hot' });
  if (insights?.topIntentMonthIds?.has?.(scooter.id)) popularityTags.push({ label: 'Top pick this month', tone: 'warm' });
  const priceForMessage = priceQuote.onSale
    ? `${formatINR(priceQuote.sale)} (was ${formatINR(priceQuote.list)})`
    : formatINR(priceQuote.sale);
  const waMessage = display.selectedVariant
    ? `Hi BISWAJIT POWER HUB, I'm interested in the ${scooter.name} — ${display.selectedVariant.name} (${priceForMessage}). Please share more details.`
    : `Hi BISWAJIT POWER HUB, I'm interested in the ${scooter.name} (${priceForMessage}). Please share more details.`;
  const batteryUpgradeWaMessage = batteryUpgradeWhatsappMessage(scooter.name);

  const productSchema = buildScooterProductSchema(scooter, { reviews, site, offers: saleOffers });
  const detailSeo = buildModelSeo(scooter, SCOOTER_SEO[scooter.id] || {
    title: `${scooter.name} Electric Scooter | Biswajit Power Hub, Berhampore`,
    description: scooter.description,
  }, saleOffers);
  const detailJsonLd = [
    breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Scooters', path: '/scooters' },
      { name: scooter.name, path: `/scooters/${scooter.id}` },
    ]),
    productSchema,
  ];

  return (
    <>
      <SEO
        title={detailSeo.title}
        description={detailSeo.description}
        path={`/scooters/${scooter.id}`}
        image={scooter.images?.[0]}
        jsonLd={detailJsonLd}
        titleTemplate={false}
        noindex={!SCOOTER_SEO[scooter.id]}
      />

      <div className="container-px min-w-0 pb-36 pt-5 sm:pb-14 sm:pt-10 lg:pb-14">
        <Breadcrumbs
          items={[
            { name: t('crumb.home'), to: '/' },
            { name: t('nav.scooters'), to: '/scooters' },
            { name: scooter.name },
          ]}
        />
        <Link to="/scooters" className="inline-flex items-center gap-1 text-sm font-semibold text-muted transition hover:text-brand-700">
          <ChevronLeft className="h-4 w-4 shrink-0" /> {t('pdp.allScooters')}
        </Link>

        <div className="mt-5 grid min-w-0 gap-7 sm:mt-6 sm:gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Gallery */}
          <Reveal className="min-w-0">
            <div className="relative">
              <ScooterGallery scooter={scooter} />
            </div>
          </Reveal>

          {/* Summary */}
          <Reveal delay={0.05} className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Badge tone={stock.tone}>{t(`stock.${scooter.stock}`)}</Badge>
              {scooter.noLicence && <Badge tone="brand">{t('card.noLicence')}*</Badge>}
              {/* Keep first viewport lean on phones: hide secondary badges until sm */}
              {scooter.noRegistration && (
                <Badge tone="accent" className="hidden sm:inline-flex">{t('card.noRegistration')}*</Badge>
              )}
              {popularityTags.slice(0, 1).map((b) => (
                <Badge key={b.label} tone={b.tone} className="hidden sm:inline-flex">{b.label}</Badge>
              ))}
              {valueBadges.slice(0, 1).map((b) => (
                <Badge key={b.id} tone={b.tone} className="hidden sm:inline-flex">
                  <span className="hidden md:inline" aria-hidden="true">{b.emoji} </span>
                  {b.label}
                </Badge>
              ))}
              {priceQuote.onSale && isBestDeal(scooter.id) ? (
                <Badge tone="hot">{t('card.bestDeal')}</Badge>
              ) : null}
            </div>
            <h1 className="mt-3 break-words font-display text-[1.65rem] font-normal leading-tight tracking-tight text-ink sm:mt-4 sm:text-3xl sm:leading-snug lg:text-4xl">
              {detailSeo.h1 || `${scooter.name} Electric Scooter in Berhampore — Price, Features & Test Ride`}
            </h1>
            <p className="mt-1 break-words text-sm text-muted sm:text-base">{scooter.tagline}</p>

            <div className="mt-5">
              {priceQuote.onSale ? (
                <SalePriceStack quote={priceQuote} size="xl" />
              ) : (
                <span className="break-words font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">{formatINR(display.price)}</span>
              )}
              <p className="mt-1 text-sm text-muted">{t('pdp.onRoad')}{display.selectedVariant ? ` · ${display.selectedVariant.name}` : ''}</p>
            </div>

            <VariantSelector scooter={scooter} selectedId={variantId} onChange={handleVariantChange} />

            {/* Specs + colours — top of purchase decision area */}
            <div className="mt-6 sm:mt-7">
              <h2 className="break-words font-display text-xl font-normal tracking-tight text-ink sm:text-2xl">{t('pdp.specs')}</h2>
              <div className="mt-2 grid grid-cols-1 sm:mt-4 sm:grid-cols-2 sm:gap-3">
                <Spec icon={BatteryCharging} label={t('pdp.batteryType')} value={display.batteryType} />
                {display.batteryWarranty && (
                  <Spec icon={ShieldCheck} label={t('pdp.batteryWarranty')} value={display.batteryWarranty} />
                )}
                <Spec icon={Cpu} label={t('pdp.batteryCapacity')} value={display.batteryCapacity} />
                {packEnergy?.kwh != null && (
                  <Spec
                    icon={BatteryCharging}
                    label="Pack energy"
                    value={[
                      packEnergy.wh != null ? `${Math.round(packEnergy.wh)} Wh` : null,
                      `${packEnergy.kwh} kWh`,
                    ].filter(Boolean).join(' · ')}
                  />
                )}
                <Spec icon={Gauge} label={t('pdp.range')} value={`${display.range} km`} />
                <Spec icon={Gauge} label={t('pdp.topSpeed')} value={`${display.topSpeed} km/h`} />
                <Spec icon={Timer} label={t('pdp.charging')} value={display.chargingTime} />
                <Spec icon={Cpu} label={t('pdp.motor')} value={display.motor} />
                <Spec icon={Weight} label={t('pdp.weight')} value={display.weight} />
                <Spec icon={Users} label={t('pdp.load')} value={display.loadCapacity} />
                <Spec icon={ShieldCheck} label={t('pdp.warranty')} value={display.warranty} />
              </div>
            </div>

            {scooter.colors?.length > 0 && (
              <div className="mt-6">
                <h3 className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-ink">
                  <Palette className="h-5 w-5 text-brand-500" /> {t('pdp.colours')}
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {scooter.colors.map((c) => (
                    <span key={c} className="break-words rounded-full bg-[#F6F7F4] px-3 py-2 text-sm font-medium text-body sm:px-4">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                variant="dealerPrimary"
                size="lg"
                icon={CalendarCheck}
                fullWidth
                className="sm:flex-1"
                onClick={() => setTestRideOpen(true)}
              >
                {t('cta.testRide')}
              </Button>
              <Button
                href={telUrl(undefined, site)}
                target="_self"
                variant="dealerSecondary"
                size="lg"
                icon={Phone}
                fullWidth
                className="sm:flex-1"
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'scooter-detail', scooterId: scooter.id })}
              >
                {t('cta.callShowroom')}
              </Button>
              <Button
                href={whatsappUrl(waMessage, site)}
                variant="whatsapp"
                size="lg"
                icon={MessageCircle}
                fullWidth
                className="!rounded-dealer sm:flex-1"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'scooter-detail', scooterId: scooter.id })}
              >
                {t('cta.whatsapp')}
              </Button>
            </div>

            <p className="mt-7 break-words text-sm leading-relaxed text-muted sm:mt-8 sm:text-base sm:text-body">
              {scooter.description}
            </p>
            <div className="mt-5 space-y-5 text-xs leading-relaxed text-muted sm:mt-6 sm:space-y-6 sm:text-sm sm:text-body md:text-base">
              <div>
                <h2 className="font-display text-lg font-normal tracking-tight text-ink/80 sm:text-2xl sm:text-ink">
                  Why riders in Berhampore choose the {scooter.name}
                </h2>
                <p className="mt-2 sm:mt-3">
                  The {scooter.name} is one of the most requested low-speed electric scooters at Biswajit
                  Power Hub in Berhampore, Murshidabad. Eligible units need no driving licence and no RTO
                  registration, charge at home for roughly ₹0.30–₹0.50 per km, and include 3 free servicing
                  plus 1 year motor &amp; controller warranty. Visit Chunakhali Bus Stand for a free test
                  ride, EMI guidance, and spare-parts support for your scooter.
                </p>
                <p className="mt-2 sm:mt-3">
                  Compare all options on our{' '}
                  <Link to="/best-electric-scooters-berhampore" className="font-semibold text-brand-600 hover:underline">
                    best electric scooters in Berhampore
                  </Link>{' '}
                  page, explore{' '}
                  <Link to="/battery-upgrade-berhampore" className="font-semibold text-brand-600 hover:underline">
                    battery upgrades
                  </Link>{' '}
                  if you need more range, or browse{' '}
                  <Link to="/scooters" className="font-semibold text-brand-600 hover:underline">
                    all scooters
                  </Link>
                  . Call 096355 05436 before you visit to confirm colour and stock across Murshidabad.
                </p>
              </div>
              <div>
                <h2 className="font-display text-lg font-normal tracking-tight text-ink/80 sm:text-2xl sm:text-ink">
                  Price, range &amp; showroom support in Murshidabad
                </h2>
                <p className="mt-2 sm:mt-3">
                  On-road pricing for the {scooter.name} {priceQuote.onSale ? `is ${formatINR(priceQuote.sale)} (was ${formatINR(priceQuote.list)})` : `starts near ${formatINR(display.price)}`} depending on
                  variant. Typical range is about {display.range} km per charge with a top speed of{' '}
                  {display.topSpeed} km/h — ideal for Berhampore town rides and many Murshidabad daily
                  routes. Our team explains battery pack options
                  {packNames ? ` (${packNames})` : ''} where available, fits genuine
                  spare parts, and never rushes a decision. {site.hours?.summaryShort || 'Open all days 9 AM–8:30 PM'}.
                </p>
              </div>
            </div>

            <PremiumPerksStrip />

            {/* Battery upgrade */}
            <div className="mt-4 overflow-hidden rounded-[28px] bg-[#F6F7F4] p-5 sm:p-6">
              <div className="flex items-start gap-3 sm:gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink">
                  <BatteryCharging className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-normal tracking-tight text-ink">{t('pdp.moreRange')}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-body">
                    Increase mileage with a higher AH battery — custom modifications tailored to your daily riding needs.
                  </p>
                  <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {[
                      'Higher AH battery options',
                      'Custom modification available',
                      'Extended range on the same model',
                      'Expert fitting at our showroom',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-body sm:text-sm">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" strokeWidth={2.5} />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Button
                    href={whatsappUrl(batteryUpgradeWaMessage, site)}
                    variant="whatsapp"
                    size="md"
                    icon={MessageCircle}
                    className="mt-4 !rounded-dealer"
                    onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'battery-upgrade', scooterId: scooter.id })}
                  >
                    {t('pdp.contactMore')}
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* Features + EMI */}
        <div className="mt-14 grid min-w-0 gap-8 lg:grid-cols-5 lg:gap-12">
          <div className="order-2 min-w-0 lg:order-1 lg:col-span-3">
            <div>
              <h3 className="flex items-center gap-2 font-display text-2xl font-normal tracking-tight text-ink">
                <Sparkles className="h-5 w-5 text-brand-500" /> {t('pdp.features')}
              </h3>
              <ul className="mt-4 grid grid-cols-1 gap-3">
                {scooter.features?.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 break-words text-sm text-body">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#3F6B12]">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            {scooter.benefits?.length > 0 && (
              <div className="mt-8 rounded-[28px] bg-[#F6F7F4] p-6">
                <h3 className="font-display text-2xl font-normal tracking-tight text-ink">Why Riders Love It</h3>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {scooter.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 break-words text-sm font-medium text-body">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="order-1 min-w-0 lg:order-2 lg:col-span-2">
            <div className="lg:sticky lg:top-[calc(var(--header-offset)+1.5rem)] lg:self-start">
              <EMICalculator price={display.price} settings={settings} scooterId={scooter.id} />
            </div>
          </div>
        </div>
      </div>

      <Modal open={testRideOpen} onClose={() => setTestRideOpen(false)} title={t('pdp.bookRideTitle')}>
        <p className="mb-4 text-sm text-muted">
          {t('pdp.bookRideHint', { name: scooter.name, city: site.address.city })}
        </p>
        <TestRideForm scooter={display} onSuccess={() => setTimeout(() => setTestRideOpen(false), 2500)} />
      </Modal>

      {/* Purchase-intent sticky CTA — above MobileLocalCTA dock (z-40 / bottom-3) */}
      <div
        className="fixed inset-x-0 z-[9997] border-t border-line bg-surface px-3 py-2.5 shadow-card lg:hidden bottom-[calc(4.25rem+env(safe-area-inset-bottom))]"
        role="region"
        aria-label={`Call about ${scooter.name}`}
      >
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-2">
          <Button
            href={telUrl(undefined, site)}
            target="_self"
            variant="dealerPrimary"
            size="sm"
            icon={Phone}
            fullWidth
            className="min-h-11 !rounded-dealer"
            onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'scooter-detail-sticky', scooterId: scooter.id })}
          >
            {t('cta.call')} {scooter.name}
          </Button>
          <Button
            href={whatsappUrl(waMessage, site)}
            variant="whatsapp"
            size="sm"
            icon={MessageCircle}
            fullWidth
            className="min-h-11 !rounded-dealer"
            onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'scooter-detail-sticky', scooterId: scooter.id })}
          >
            {t('cta.whatsapp')}
          </Button>
        </div>
      </div>
    </>
  );
}
