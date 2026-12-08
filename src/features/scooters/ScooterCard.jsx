import { scooterPrimaryPhoto } from '@/lib/catalogModelPhotos';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gauge, BatteryCharging, ArrowRight } from 'lucide-react';
import { ScooterImage } from '@/components/common/ScooterImage';
import { Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { formatINR } from '@/lib/utils';
import { emiFrom } from '@/lib/finance';
import { useFinance } from '@/context/FinanceSettingsContext';
import { STOCK_LABELS } from '@/data/scooters';
import {
  formatRangeRange,
  formatVariantNames,
  hasVariants,
} from '@/lib/scooterVariants';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { SalePriceStack } from '@/components/common/SaleMark';
import { getVerifiedStartingPrice } from '@/lib/verifiedPricing';

export function ScooterCard({ scooter, index = 0, valueBadges = [], popularityTags = [], imageOverride }) {
  const { t } = useLocale();
  const { settings } = useFinance();
  const { quote, isBestDeal } = useSaleOffers();
  const stock = STOCK_LABELS[scooter.stock] || STOCK_LABELS.in_stock;
  const verifiedPrice = getVerifiedStartingPrice(scooter);
  const pricingVerified = verifiedPrice != null;
  const priceQuote = quote(verifiedPrice || 0, scooter.id);
  const emi = emiFrom({ price: priceQuote.sale, settings });
  const packNames = hasVariants(scooter) ? formatVariantNames(scooter, ' & ') : null;
  const extraBadges = [
    ...popularityTags,
    ...valueBadges.map((b) => ({
      label: `${b.emoji} ${b.label}`,
      tone: b.tone,
    })),
  ];
  const imgSrc = scooterPrimaryPhoto(scooter, imageOverride);

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.06, 0.3), ease: [0.22, 1, 0.36, 1] }}
      className="group flex h-full flex-col"
    >
      <Link to={`/scooters/${scooter.id}`} className="relative block overflow-hidden bg-surface-alt">
        <ScooterImage
          src={imgSrc}
          alt={`${scooter.name} electric scooter at Biswajit Power Hub Berhampore`}
          hue={scooter.hue}
          name={scooter.name}
          width={600}
          height={450}
          loading="lazy"
          className="aspect-[4/3] w-full max-w-full bg-surface-alt transition-transform duration-500 ease-premium group-hover:scale-[1.02]"
        />
        <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1">
          <Badge tone={stock.tone}>{t(`stock.${scooter.stock}`)}</Badge>
          {scooter.noLicence && <Badge tone="success">{t('card.noLicence')}*</Badge>}
          {pricingVerified && priceQuote.onSale && isBestDeal(scooter.id) ? (
            <Badge tone="hot" className="hidden sm:inline-flex">{t('card.bestDeal')}</Badge>
          ) : null}
          {extraBadges.slice(0, 1).map((b) => (
            <Badge key={b.label} tone={b.tone} className="hidden sm:inline-flex">
              {b.label}
            </Badge>
          ))}
        </div>
      </Link>

      <div className="flex flex-1 flex-col border-b border-line pb-4 pt-3.5 sm:pb-5 sm:pt-4">
        <h3 className="font-display text-base font-bold text-heading sm:text-lg">{scooter.name}</h3>
        <p className="mt-0.5 line-clamp-2 break-words text-sm text-muted">{scooter.tagline}</p>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-body sm:mt-3 sm:gap-4">
          <span className="inline-flex items-center gap-1.5">
            <BatteryCharging className="h-4 w-4 text-brand-600" strokeWidth={2.2} />
            {formatRangeRange(scooter)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Gauge className="h-4 w-4 text-brand-600" strokeWidth={2.2} />
            {scooter.topSpeed} km/h
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2.5 pt-4 sm:gap-3 sm:pt-5">
          <div className="min-w-0">
            {pricingVerified ? (
              <>
                <p className="text-xs font-medium text-muted">{priceQuote.onSale ? t('card.salePrice') : t('card.starting')}</p>
                <SalePriceStack quote={priceQuote} size="md" caption={false} />
              </>
            ) : <p className="text-xs font-semibold text-muted">{t('pdp.priceUnavailable')}</p>}
            {packNames && (
              <p className="mt-0.5 truncate text-xs text-muted">{packNames}</p>
            )}
            {pricingVerified && <p className="mt-0.5 text-xs font-semibold text-brand-700">{t('card.emiFrom', { amount: formatINR(emi) })}</p>}
          </div>
          <Button
            to={`/scooters/${scooter.id}`}
            variant="primary"
            size="sm"
            iconRight={ArrowRight}
            className="shrink-0"
            aria-label={`Book test ride for ${scooter.name}`}
          >
            {t('card.testRide')}
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
