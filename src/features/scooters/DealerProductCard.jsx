import { Link } from 'react-router-dom';
import { ScooterImage } from '@/components/common/ScooterImage';
import { Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import {
  formatBatteryCapacityRange,
  formatRangeRange,
  getStartingPrice,
} from '@/lib/scooterVariants';
import { STOCK_LABELS } from '@/data/scooters';
import { cn, formatINR } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { SalePriceStack } from '@/components/common/SaleMark';
import { emiFrom } from '@/lib/finance';
import { useFinance } from '@/context/FinanceSettingsContext';

/**
 * Dealer-style product card with smart discovery badges (trending / value).
 */
export function DealerProductCard({ scooter, imageOverride, tags = [], className }) {
  const { t } = useLocale();
  const { settings } = useFinance();
  const { quote, isBestDeal } = useSaleOffers();
  if (!scooter) return null;
  const priceQuote = quote(getStartingPrice(scooter), scooter.id);
  const emi = emiFrom({ price: priceQuote.sale, settings });
  const battery = formatBatteryCapacityRange(scooter);
  const range = formatRangeRange(scooter);
  const topSpeed = scooter.topSpeed ?? '—';
  const imgSrc = imageOverride || scooter.images?.[0];
  const stock = STOCK_LABELS[scooter.stock] || STOCK_LABELS.in_stock;

  const mobileTags = tags.slice(0, 1);
  const showBadges =
    scooter.noLicence ||
    scooter.stock === 'out_of_stock' ||
    scooter.stock === 'low_stock' ||
    (priceQuote.onSale && isBestDeal(scooter.id)) ||
    tags.length > 0;

  return (
    <article
      className={cn('flex h-full flex-col overflow-hidden rounded-2xl bg-[#F6F7F4] text-center ring-1 ring-black/5 sm:rounded-[28px] [content-visibility:auto] [contain-intrinsic-size:auto_36rem]', className)}
    >
      <Link to={`/scooters/${scooter.id}`} className="relative block bg-white px-2 pt-2">
        <ScooterImage
          src={imgSrc}
          alt={`${scooter.name} electric scooter at Biswajit Power Hub Berhampore`}
          hue={scooter.hue}
          name={scooter.name}
          width={600}
          height={450}
          loading="lazy"
          className="mx-auto aspect-[4/3] w-full max-w-full bg-surface-alt"
          fit="cover"
        />
        {showBadges && (
          <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap justify-start gap-1">
            {(scooter.stock === 'out_of_stock' || scooter.stock === 'low_stock') && (
              <Badge tone={stock.tone}>{t(`stock.${scooter.stock}`)}</Badge>
            )}
            {scooter.noLicence && <Badge tone="success">{t('card.noLicence')}</Badge>}
            {priceQuote.onSale && isBestDeal(scooter.id) ? (
              <Badge tone="hot" className="hidden sm:inline-flex">{t('card.bestDeal')}</Badge>
            ) : null}
            {mobileTags.map((tag) => (
              <Badge key={tag.id || tag.label} tone={tag.tone || 'brand'} className="sm:hidden">
                {tag.id === 'trending' || tag.id === 'hot' ? t(`tag.${tag.id}`) : tag.label}
              </Badge>
            ))}
            {tags.map((tag) => (
              <Badge key={`d-${tag.id || tag.label}`} tone={tag.tone || 'brand'} className="hidden sm:inline-flex">
                {tag.id === 'trending' || tag.id === 'hot' ? t(`tag.${tag.id}`) : tag.label}
              </Badge>
            ))}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-2.5 pb-4 pt-3 sm:px-2 sm:pb-5">
        <h3 className="font-display text-lg font-normal tracking-tight text-ink sm:text-xl md:text-2xl">
          {scooter.name}
        </h3>

        <div className="mt-3 flex border-y border-black/10 py-2.5 sm:mt-4 sm:py-3">
          <div className="dealer-spec-divider w-1/3 px-0.5 sm:px-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted sm:text-xs">
              {t('pdp.range')}
            </p>
            <p className="mt-1 text-xs font-bold text-body sm:text-sm">{range}</p>
          </div>
          <div className="dealer-spec-divider w-1/3 px-0.5 sm:px-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted sm:text-xs">
              {t('pdp.topSpeed')}
            </p>
            <p className="mt-1 text-xs font-bold text-body sm:text-sm">{topSpeed} km/h</p>
          </div>
          <div className="dealer-spec-divider w-1/3 px-0.5 sm:px-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted sm:text-xs">
              {t('pdp.batteryCapacity')}
            </p>
            <p className="mt-1 text-xs font-bold text-body sm:text-sm">{battery}</p>
          </div>
        </div>

        <div className="mt-3 sm:mt-4">
          {priceQuote.onSale ? null : (
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{t('card.starting')}</p>
          )}
          <SalePriceStack quote={priceQuote} size="md" align="center" />
          <p className="mt-1 text-xs font-semibold text-brand-700">{t('card.emiFrom', { amount: formatINR(emi) })}</p>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:mt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
          <Button to={`/scooters/${scooter.id}`} variant="dealerPrimary" size="sm" className="w-full sm:w-auto">
            {t('card.viewMore')}
          </Button>
          <Button to="/test-ride-berhampore" variant="dealerSecondary" size="sm" className="w-full sm:w-auto">
            {t('cta.testRide')}
          </Button>
        </div>
      </div>
    </article>
  );
}
