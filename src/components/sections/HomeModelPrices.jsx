import { useMemo, useState } from 'react';
import { ArrowUpRight, BatteryCharging, Gauge } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ScooterImage } from '@/components/common/ScooterImage';
import { SalePriceStack } from '@/components/common/SaleMark';
import { useFinance } from '@/context/FinanceSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { emiFrom } from '@/lib/finance';
import { buildShowroomGuides, sortByShowroomPrice } from '@/lib/shopperGuide';
import { getScooterVariants, withVariant } from '@/lib/scooterVariants';
import { getVerifiedStartingPrice, hasVerifiedPackPrices } from '@/lib/verifiedPricing';
import { formatINR } from '@/lib/utils';

const PREFERRED_PACKS = ['standard', 'lithium-pro'];

/** A single, spacious model stage with model tabs and pack-aware pricing. */
export function HomeModelPrices({ scooters = [] }) {
  const { t } = useLocale();
  const { quote, offers } = useSaleOffers();
  const { settings } = useFinance();
  const { photos } = useSitePhotos();
  const board = useMemo(() => sortByShowroomPrice(scooters, offers), [scooters, offers]);
  const [modelId, setModelId] = useState('');
  const selected = board.find((scooter) => String(scooter.id) === String(modelId)) || board[0];
  const variants = selected ? getScooterVariants(selected) : [];
  const [variantId, setVariantId] = useState('');
  if (!selected) return null;

  const activeVariant = variants.find((variant) => variant.id === variantId) || variants[0];
  const display = withVariant(selected, activeVariant?.id ?? null);
  const pricingVerified = activeVariant
    ? hasVerifiedPackPrices(selected) && Number(activeVariant.price) > 0
    : getVerifiedStartingPrice(selected) != null;
  const verifiedPrice = activeVariant && pricingVerified
    ? Number(activeVariant.price)
    : getVerifiedStartingPrice(selected);
  const priceQuote = quote(verifiedPrice || 0, selected.id);
  const emi = emiFrom({ price: priceQuote.sale, settings });
  const guide = buildShowroomGuides(board, offers).find((item) => String(item.id) === String(selected.id));
  const role = guide && ['lowest', 'bestDeal'].includes(guide.role) ? t(`guide.${guide.role}`) : '';
  const modelImage = photos?.models?.[selected.id]?.url || selected.images?.[0] || null;
  const packChoices = variants.length > 1
    ? [...variants].sort((a, b) => PREFERRED_PACKS.indexOf(a.id) - PREFERRED_PACKS.indexOf(b.id))
    : [];
  const modelHref = `/scooters/${selected.id}${activeVariant?.id ? `?variant=${encodeURIComponent(activeVariant.id)}` : ''}`;

  return (
    <section className="model-showcase" aria-labelledby="models-heading">
      <div className="container-px">
        <div className="model-showcase-heading">
          <div>
            <p className="eyebrow">{t('home.modelTheme')}</p>
            <h2 id="models-heading" className="dealer-section-title mt-2">{t('home.family')}</h2>
          </div>
          <Link to="/scooters" className="model-showcase-all">
            {t('home.ourModels')} <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="model-tabs" role="tablist" aria-label={t('home.family')}>
          {board.map((scooter) => (
            <button
              key={scooter.id}
              type="button"
              role="tab"
              aria-selected={String(selected.id) === String(scooter.id)}
              onClick={() => {
                setModelId(String(scooter.id));
                setVariantId('');
              }}
              className={`model-tab${String(selected.id) === String(scooter.id) ? ' is-active' : ''}`}
            >
              {scooter.name}
            </button>
          ))}
        </div>

        <motion.div
          key={selected.id}
          className="model-stage"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          role="tabpanel"
        >
          <div className="model-stage-media">
            <ScooterImage
              src={modelImage}
              alt={`${selected.name} electric scooter`}
              hue={selected.hue}
              name={selected.name}
              width={1000}
              height={750}
              loading="lazy"
              className="h-full w-full"
              fit="contain"
            />
            <span className="model-stage-index">{String(board.indexOf(selected) + 1).padStart(2, '0')} / {String(board.length).padStart(2, '0')}</span>
          </div>
          <div className="model-stage-copy">
            {role && <span className="model-stage-badge">{role}</span>}
            <p className="eyebrow">{t('home.yoursFrom')}</p>
            <h3 className="model-stage-name">{selected.name}</h3>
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
              {pricingVerified ? (
                <>
                  <SalePriceStack quote={priceQuote} size="md" align="start" caption={false} />
                  <span className="model-stage-emi">{t('card.emiFrom', { amount: formatINR(emi) })}</span>
                </>
              ) : (
                <span className="model-stage-emi">{t('pdp.priceUnavailable')}</span>
              )}
            </div>

            <div className="model-stage-stats">
              <div><Gauge size={16} aria-hidden="true" /><span>{activeVariant?.range ? `${activeVariant.range} km` : selected.range ? `${selected.range} km` : '—'}</span></div>
              <div><BatteryCharging size={16} aria-hidden="true" /><span>{display.batteryCapacity || selected.batteryCapacity || '—'}</span></div>
            </div>

            <Link to={modelHref} className="model-stage-cta">
              {t('home.ourModels')} <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
