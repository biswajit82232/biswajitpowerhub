import { useEffect, useState } from 'react';
import { useParams, Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  BatteryCharging, Gauge, MapPin, MessageCircle, CalendarCheck, Phone,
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
import { isUnverifiedExemptionCopy, LICENCE_ANSWER_BN, LICENCE_ANSWER_EN } from '@/lib/catalogLicence';
import { EMICalculator } from '@/features/emi/EMICalculator';
import { TestRideForm } from '@/features/leads/TestRideForm';
import { VariantSelector } from '@/features/scooters/VariantSelector';
import { getScooterById, getScooters } from '@/features/scooters/scooterService';
import { getScooterInsights } from '@/features/analytics/popularityService';
import { useFinance } from '@/context/FinanceSettingsContext';
import { getAllValueBadges } from '@/lib/valueBadges';
import { useAsync } from '@/hooks/useAsync';
import { formatINR } from '@/lib/utils';
import { resolveInitialVariantId, withVariant } from '@/lib/scooterVariants';
import { getModelDetailFacts, knownDetailText } from '@/lib/modelDetailFacts';
import { resolveLegacyScooterId } from '@/lib/legacyScooters';
import { STOCK_LABELS } from '@/data/scooters';
import { isScooterIndexable } from '@/data/seoReady';
import { whatsappUrl, telUrl } from '@/config/site';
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
import { formatPackEstimate, lowestAvailableBundle, packEstimatedRange, packWarrantyText, selectableBundlePacks } from '@/lib/bundlePresentation';
import { BestBundleRange } from '@/features/scooters/BundleSummary';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { getApprovedReviews } from '@/features/reviews/reviewService';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { SalePriceStack } from '@/components/common/SaleMark';
import { getVerifiedStartingPrice, hasVerifiedPackPrices } from '@/lib/verifiedPricing';

function Spec({ label, value, icon: Icon }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-sky-100 bg-white p-3 sm:p-4">
      <dt className="flex min-w-0 items-center gap-2 text-xs font-semibold leading-snug text-slate-700">
        <Icon size={16} aria-hidden="true" className="shrink-0 text-sky-800" />
        <span>{label}</span>
      </dt>
      <dd className="break-words font-display text-lg font-medium leading-tight text-slate-950 sm:text-xl">{value}</dd>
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
  const { t, locale } = useLocale();
  const [, setSearchParams] = useSearchParams();
  const { data: scooter, loading } = useAsync(() => getScooterById(id), [id]);
  const { data: reviews } = useAsync(() => getApprovedReviews(), []);
  const { settings } = useFinance();
  const { offers: saleOffers, quote, isBestDeal, batteryRevision } = useSaleOffers();
  const { data: insights } = useAsync(async () => {
    const all = await getScooters();
    return getScooterInsights(all);
  }, []);
  const [testRideOpen, setTestRideOpen] = useState(false);
  const [variantId, setVariantId] = useState(() => initialVariantId || null);

  useEffect(() => {
    scrollToTop();
  }, [id]);

  useEffect(() => {
    if (scooter) {
      const entry = !initialVariantId ? lowestAvailableBundle(scooter, quote) : null;
      setVariantId(entry?.pack?.id ?? resolveInitialVariantId(scooter, initialVariantId));
    }
  }, [scooter, initialVariantId, batteryRevision, quote]);

  const display = scooter ? withVariant(scooter, variantId) : null;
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

  const facts = getModelDetailFacts(scooter, display);
  const bn = locale === 'bn';
  const number = new Intl.NumberFormat(bn ? 'bn-IN' : 'en-IN', { maximumFractionDigits: 2 });
  const selectedPack = display.selectedVariant;
  const selectedWarranty = packWarrantyText(facts.selectedBatteryWarranty);
  const estimate = !display.invalidVariantSelection && scooter.stock !== 'out_of_stock' && (!selectedPack || selectableBundlePacks(scooter).some((pack) => pack.id === selectedPack.id))
    ? packEstimatedRange(selectedPack || (facts.range ? { range: facts.range } : null)) : null;
  const specs = [
    { id: 'range', value: formatPackEstimate(estimate, locale), label: bn ? 'আনুমানিক রেঞ্জ' : 'Estimated range', icon: MapPin },
    { id: 'speed', value: facts.topSpeed, unit: bn ? 'কিমি/ঘণ্টা' : 'km/h', label: t('pdp.topSpeed'), icon: Gauge },
    { id: 'capacity', value: facts.capacity, unit: 'Ah', label: t('pdp.batteryCapacity'), icon: BatteryCharging },
  ].filter(({ value }) => value !== null);
  const colours = [...new Set((Array.isArray(scooter.colors) ? scooter.colors : []).map(knownDetailText).filter(Boolean))];
  const description = isUnverifiedExemptionCopy(scooter.description) ? null : knownDetailText(scooter.description);
  const priceQuote = quote(display.price, scooter.id);
  const pricingVerified = display.invalidVariantSelection || scooter.stock === 'out_of_stock' || (selectedPack && !selectableBundlePacks(scooter).some((pack) => pack.id === selectedPack.id)) ? false : display.selectedVariant
    ? hasVerifiedPackPrices(scooter) && Number(display.price) > 0
    : getVerifiedStartingPrice(scooter) != null;
  const stock = STOCK_LABELS[scooter.stock] || STOCK_LABELS.in_stock;
  const valueBadges = getAllValueBadges(scooter.id, insights?.valueBadges);
  const popularityTags = [];
  if (insights?.popularWeekIds?.has?.(scooter.id)) popularityTags.push({ label: 'Trending this week', tone: 'hot' });
  if (insights?.topIntentMonthIds?.has?.(scooter.id)) popularityTags.push({ label: 'Top pick this month', tone: 'warm' });
  const priceForMessage = !pricingVerified ? '' : priceQuote.onSale
    ? `${formatINR(priceQuote.sale)} (was ${formatINR(priceQuote.list)})`
    : formatINR(priceQuote.sale);
  const packLabel = display.selectedVariant ? ` — ${display.selectedVariant.name}` : '';
  const quotedPrice = priceForMessage ? ` (${priceForMessage})` : '';
  const waMessage = `Hi BISWAJIT POWER HUB, I'm interested in the ${scooter.name}${packLabel}${quotedPrice}. Please share more details.`;

  const productSchema = buildScooterProductSchema({ ...scooter, description: description || undefined }, { reviews, site, offers: saleOffers });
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
        noindex={!isScooterIndexable(scooter)}
      />

      <div className="container-px min-w-0 pb-12 pt-4 sm:pb-14 sm:pt-8">
        <Breadcrumbs
          items={[
            { name: t('crumb.home'), to: '/' },
            { name: t('nav.scooters'), to: '/scooters' },
            { name: scooter.name },
          ]}
        />

        <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-2 lg:gap-10">
          {/* Gallery */}
          <Reveal className="min-w-0">
            <div className="relative">
              <ScooterGallery scooter={scooter} />
            </div>
          </Reveal>

          {/* Summary */}
          <Reveal delay={0.05} className="min-w-0">
            <div className="product-buy-box">
            <h1 className="font-display text-[clamp(1.75rem,8vw,2.25rem)] font-normal leading-[1.1] tracking-tight text-ink sm:text-5xl">
              {scooter.name}
            </h1>
            {scooter.tagline && <p className="mt-2 max-w-md text-sm leading-relaxed text-body sm:text-base">{scooter.tagline}</p>}

            <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:mt-4 sm:gap-2">
              <Badge tone={stock.tone}>{t(`stock.${scooter.stock}`)}</Badge>
              {/* Keep first viewport lean on phones: hide secondary badges until sm */}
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

            <div className="mt-4 sm:mt-5">
              {pricingVerified ? priceQuote.onSale ? (
                <SalePriceStack quote={priceQuote} size="xl" />
              ) : (
                <span className="break-words font-display text-3xl font-normal tracking-tight text-ink sm:text-4xl">{formatINR(display.price)}</span>
              ) : <p className="text-sm font-semibold text-muted">{t('pdp.priceUnavailable')}</p>}
              {pricingVerified && <p className="mt-1 text-sm text-muted">{t('pdp.onRoad')}{display.selectedVariant ? ` · ${display.selectedVariant.name}` : ''}</p>}
            </div>

            <VariantSelector
              scooter={scooter}
              selectedId={variantId}
              onChange={handleVariantChange}
              showPrices={hasVerifiedPackPrices(scooter)}
            />

            <BestBundleRange scooter={scooter} className="mt-3 break-words text-xs text-body" />

            {selectedWarranty && (
              <p className="mt-3 break-words rounded-xl bg-sky-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
                <strong>{t('pdp.batteryWarranty')}:</strong> {selectedWarranty}
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              <Button
                variant="dealerPrimary"
                size="md"
                icon={CalendarCheck}
                fullWidth
                className="col-span-2 min-h-12 min-w-0 sm:col-span-1"
                onClick={() => setTestRideOpen(true)}
              >
                {t('cta.testRide')}
              </Button>
              <Button
                href={telUrl(undefined, site)}
                target="_self"
                variant="dealerSecondary"
                size="md"
                icon={Phone}
                fullWidth
                className="min-h-12 min-w-0"
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'scooter-detail', scooterId: scooter.id })}
              >
                {t('cta.callShowroom')}
              </Button>
              <Button
                href={whatsappUrl(waMessage, site)}
                variant="whatsapp"
                size="md"
                icon={MessageCircle}
                fullWidth
                className="!rounded-dealer min-h-12 min-w-0"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'scooter-detail', scooterId: scooter.id })}
              >
                {t('cta.whatsapp')}
              </Button>
            </div>

            <div className="mt-6 min-w-0 sm:mt-7">
              {pricingVerified
                ? <EMICalculator price={display.price} settings={settings} scooterId={scooter.id} />
                : <p className="rounded-xl bg-[#f4f5ef] p-4 text-sm leading-relaxed text-muted">{t('pdp.priceUnavailable')}</p>}
            </div>

            {(specs.length > 0 || colours.length > 0) && (
              <section className="mt-6 rounded-2xl bg-gradient-to-br from-sky-50 to-teal-50 p-3 sm:mt-7 sm:p-4" aria-labelledby="model-specs-title">
                <h2 id="model-specs-title" className="font-display text-xl font-normal tracking-tight text-ink sm:text-2xl">
                  {t('pdp.specs')}
                </h2>
                {specs.length > 0 && (
                  <dl className="mt-3 grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,6.75rem),1fr))] gap-2">
                    {specs.map(({ id, label, value, unit, icon }) => (
                      <Spec key={id} label={label} value={unit ? `${number.format(value)} ${unit}` : value} icon={icon} />
                    ))}
                  </dl>
                )}
                {estimate && <p className="mt-2 text-sm leading-relaxed text-body">{bn ? 'রেঞ্জ নির্বাচিত ব্যাটারির আনুমানিক হিসাব। বোঝা, রাস্তা, গতি ও ব্যাটারির অবস্থার সঙ্গে বদলাতে পারে।' : 'Estimated range is for the selected battery. Actual range varies with load, route, speed and battery condition.'}</p>}
                {colours.length > 0 && (
                  <div className="mt-3">
                    <h3 className="text-xs font-semibold text-slate-700">{t('pdp.colours')}</h3>
                    <ul className="mt-2 flex flex-wrap gap-1.5" role="list">
                      {colours.map((colour) => (
                        <li key={colour} className="break-words rounded-full border border-sky-100 bg-white px-2.5 py-1 text-xs font-medium text-slate-800">
                          {colour}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            <div className="mt-6 border-t border-line pt-4 text-sm leading-relaxed text-body">
              {description && <p className="mb-3 break-words">{description}</p>}
              <p className="mt-2 text-sm leading-relaxed text-body">{bn ? LICENCE_ANSWER_BN : LICENCE_ANSWER_EN}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <Link to="/scooters" className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline underline-offset-4">
                  {t('nav.scooters')}
                </Link>
                <Link to="/battery-upgrade-berhampore" className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline underline-offset-4">
                  {t('pdp.moreRange')}
                </Link>
              </div>
            </div>
            </div>
          </Reveal>
        </div>
      </div>

      <Modal open={testRideOpen} onClose={() => setTestRideOpen(false)} title={t('pdp.bookRideTitle')}>
        <p className="mb-4 text-sm text-muted">
          {t('pdp.bookRideHint', { name: scooter.name, city: site.address.city })}
        </p>
        <TestRideForm scooter={display} onSuccess={() => setTimeout(() => setTestRideOpen(false), 2500)} />
      </Modal>

    </>
  );
}
