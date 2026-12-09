import { LoadingRegion } from '@/components/ui/Loading';
import { ScooterCardSkeleton } from '@/components/ui/Skeleton';
import { scooterPrimaryPhoto } from '@/lib/catalogModelPhotos';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BatteryCharging } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ScooterImage } from '@/components/common/ScooterImage';
import { SalePriceStack } from '@/components/common/SaleMark';
import { useFinance } from '@/context/FinanceSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { emiFrom } from '@/lib/finance';
import { buildShowroomGuides, sortByShowroomPrice } from '@/lib/shopperGuide';
import { lowestAvailableBundle, selectableBundlePacks } from '@/lib/bundlePresentation';
import { BestBundleRange, BundleEntryLabel } from '@/features/scooters/BundleSummary';
import { formatINR } from '@/lib/utils';
import { HomeSketchArrow, HomeSketchLine } from './HomeSketch';

const PREFERRED_PACKS = ['standard', 'lithium-pro'];

function ModelCard({ selected, guide, t, locale, quote, settings, photos }) {
  const variants = selectableBundlePacks(selected);
  const [variantId, setVariantId] = useState('');
  const entry = lowestAvailableBundle(selected, quote);
  const activeVariant = variants.find((variant) => variant.id === variantId) || entry?.pack || variants[0];
  const priceQuote = entry?.priced;
  const emi = priceQuote ? emiFrom({ price: priceQuote.sale, settings }) : null;
  const selectedQuote = entry?.pack && activeVariant?.id !== entry.pack.id
    ? quote(activeVariant.price, selected.id) : null;
  const role = guide && ['lowest', 'bestDeal'].includes(guide.role) ? t(`guide.${guide.role}`) : '';
  const modelImage = scooterPrimaryPhoto(selected, photos?.models?.[selected.id]?.url);
  const packChoices = variants.length > 1
    ? [...variants].sort((a, b) => PREFERRED_PACKS.indexOf(a.id) - PREFERRED_PACKS.indexOf(b.id))
    : [];
  const modelHref = `/scooters/${selected.id}${activeVariant?.id ? `?variant=${encodeURIComponent(activeVariant.id)}` : ''}`;

  const stock = ['in_stock', 'low_stock', 'out_of_stock'].includes(selected.stock)
    ? t(`stock.${selected.stock}`)
    : '';
  return (
    <article data-model-card className="flex min-w-0 snap-start flex-col overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm">
      <div className="bg-gradient-to-br from-sky-50 to-teal-50 p-2">
        <ScooterImage
          key={modelImage}
          src={modelImage}
          alt={selected.name}
          hue={selected.hue}
          name={selected.name}
          width={1000}
          height={750}
          loading="lazy"
          naturalFrame
          className={`w-full rounded-2xl${modelImage ? '' : ' aspect-[4/3]'}`}
        />
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          {stock && <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-slate-700">{stock}</span>}
          {role && <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">{role}</span>}
        </div>
        <h3 className="mt-2 break-words font-display text-2xl tracking-tight text-slate-900">{selected.name}</h3>
        {selected.description && <p className="model-stage-description">{selected.description}</p>}
        {packChoices.length > 0 && (
          <fieldset className="model-pack-picker">
            <legend>{t('home.batteryStandard')} / {t('home.batteryLithium')}</legend>
            <div className="model-pack-options">
              {packChoices.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setVariantId(variant.id)}
                  aria-pressed={activeVariant?.id === variant.id}
                  className={`model-pack-option${activeVariant?.id === variant.id ? ' is-active' : ''}`}
                >
                  <BatteryCharging size={15} aria-hidden="true" />
                  {variant.name}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="model-stage-price">
          {priceQuote ? (
            <>
              <BundleEntryLabel pack={entry.pack} className="basis-full text-xs font-semibold text-body" />
              <SalePriceStack quote={priceQuote} size="md" align="start" caption={false} />
              <span className="model-stage-emi">{t('card.emiFrom', { amount: formatINR(emi) })}</span>
            </>
          ) : (
            <span className="model-stage-emi">{t('pdp.priceUnavailable')}</span>
          )}
        </div>

        {selectedQuote?.sale > 0 && (
          <p className="mt-2 break-words text-xs font-semibold text-body">
            {locale === 'bn' ? 'নির্বাচিত ব্যাটারি' : 'Selected pack'} · {activeVariant.name}: {formatINR(selectedQuote.sale)}
          </p>
        )}
        <BestBundleRange scooter={selected} className="mt-3 break-words text-sm text-body" />

        <div className="mt-auto pt-3">
          <Link
            to={modelHref}
            aria-label={t('home.familyDetails', { name: selected.name })}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-sky-100 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-sky-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-safe:transition-colors"
          >
            {t('card.viewMore')} <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function HomeModelPrices({ scooters = [], loading = false }) {
  const { t, locale } = useLocale();
  const { quote, offers } = useSaleOffers();
  const { settings } = useFinance();
  const { photos } = useSitePhotos();
  const board = sortByShowroomPrice(scooters, offers);
  const guides = buildShowroomGuides(board, offers);
  const track = useRef(null);
  const [edges, setEdges] = useState({ back: false, forward: false });
  const hasModels = board.length > 0;

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    function syncEdges() {
      const next = {
        back: element.scrollLeft > 2,
        forward: element.scrollLeft < element.scrollWidth - element.clientWidth - 2,
      };
      setEdges((prev) => prev.back === next.back && prev.forward === next.forward ? prev : next);
    }
    syncEdges();
    element.addEventListener('scroll', syncEdges, { passive: true });
    const observer = new ResizeObserver(syncEdges);
    observer.observe(element);
    return () => {
      element.removeEventListener('scroll', syncEdges);
      observer.disconnect();
    };
  }, [hasModels, board.length]);

  function step(direction) {
    const element = track.current;
    if (!element || !(direction < 0 ? edges.back : edges.forward)) return;
    const first = element.children[0];
    const second = element.children[1];
    if (!first || !second) return;
    const stride = second.offsetLeft - first.offsetLeft;
    if (stride <= 0) return;
    const index = direction > 0
      ? Math.floor(element.scrollLeft / stride + 0.03) + 1
      : Math.ceil(element.scrollLeft / stride - 0.03) - 1;
    const left = Math.max(0, Math.min(index * stride, element.scrollWidth - element.clientWidth));
    element.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  if (!hasModels && !loading) return null;
  return (
    <section className="model-showcase" aria-labelledby="models-heading">
      <div className="container-px">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">{t('home.modelTheme')}</p>
            <h2 id="models-heading" className="dealer-section-title mt-2">{t('home.family')}</h2>
            <HomeSketchLine />
          </div>
          <Link to="/scooters" className="model-showcase-all hover:underline">
            {t('home.ourModels')} <HomeSketchArrow />
          </Link>
        </div>
        {!hasModels && loading && (
          <LoadingRegion label={locale === 'bn' ? 'স্কুটার মডেল লোড হচ্ছে…' : 'Loading scooter models'} className="mt-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ScooterCardSkeleton />
              <div className="hidden sm:block"><ScooterCardSkeleton /></div>
              <div className="hidden lg:block"><ScooterCardSkeleton /></div>
            </div>
          </LoadingRegion>
        )}
        {board.length > 1 && (
          <div className="mt-3 flex justify-end gap-2">
            {[[-1, 'familyPrev', ArrowLeft, edges.back], [1, 'familyNext', ArrowRight, edges.forward]].map(([direction, label, Icon, enabled]) => (
              <button
                key={label}
                type="button"
                aria-label={t(`home.${label}`)}
                aria-controls="showroom-models-track"
                aria-disabled={!enabled}
                onClick={() => step(direction)}
                className="grid size-11 place-items-center rounded-full border border-sky-200 bg-white text-slate-900 hover:bg-sky-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 aria-disabled:cursor-default aria-disabled:border-slate-200 aria-disabled:text-slate-500 motion-safe:transition-colors"
              >
                <Icon size={19} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        {hasModels && <div
          id="showroom-models-track"
          ref={track}
          className="relative mt-3 grid snap-x snap-mandatory auto-cols-[88%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:thin] sm:auto-cols-[calc((100%_-_0.75rem)/2)] lg:auto-cols-[calc((100%_-_1.5rem)/3)]"
        >
          {board.map((selected) => (
            <ModelCard
              key={selected.id}
              selected={selected}
              guide={guides.find((item) => String(item.id) === String(selected.id))}
              t={t}
              locale={locale}
              quote={quote}
              settings={settings}
              photos={photos}
            />
          ))}
        </div>}
      </div>
    </section>
  );
}
