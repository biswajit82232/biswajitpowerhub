import { scooterPrimaryPhoto } from '@/lib/catalogModelPhotos';
import { Link } from 'react-router-dom';
import { ScooterImage } from '@/components/common/ScooterImage';
import { Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { STOCK_LABELS } from '@/data/scooters';
import { cn, formatINR } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { SalePriceStack } from '@/components/common/SaleMark';
import { emiFrom } from '@/lib/finance';
import { useFinance } from '@/context/FinanceSettingsContext';
import { lowestAvailableBundle } from '@/lib/bundlePresentation';
import { positiveDetailNumber } from '@/lib/modelDetailFacts';
import { BestBundleRange, BundleEntryLabel } from '@/features/scooters/BundleSummary';

/**
 * Dealer-style product card with smart discovery badges (trending / value).
 */
export function DealerProductCard({ scooter, imageOverride, tags = [], className }) {
  const { t } = useLocale();
  const { settings } = useFinance();
  const { quote, isBestDeal } = useSaleOffers();
  if (!scooter) return null;
  const entry = lowestAvailableBundle(scooter, quote);
  const priceQuote = entry?.priced;
  const pricingVerified = Boolean(entry);
  const emi = pricingVerified ? emiFrom({ price: priceQuote.sale, settings }) : null;
  const topSpeed = positiveDetailNumber(scooter.topSpeed);
  const imgSrc = scooterPrimaryPhoto(scooter, imageOverride);
  const stock = STOCK_LABELS[scooter.stock] || STOCK_LABELS.in_stock;

  const mobileTags = tags.slice(0, 1);
  const showBadges =
    scooter.noLicence ||
    scooter.stock === 'out_of_stock' ||
    scooter.stock === 'low_stock' ||
    (pricingVerified && priceQuote.onSale && isBestDeal(scooter.id)) ||
    tags.length > 0;

  return (
    <article
      className={cn('dealer-product-card flex h-full flex-col bg-white text-center', className)}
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
            {pricingVerified && priceQuote.onSale && isBestDeal(scooter.id) ? (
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

      <div className="flex flex-1 flex-col items-center border-t border-line px-2 pb-6 pt-4">
        <h3 className="font-display text-2xl font-normal tracking-tight text-ink">
          {scooter.name}
        </h3>
        {pricingVerified ? (
          <>
            <BundleEntryLabel pack={entry.pack} className="mt-3 text-xs font-semibold text-body" />
            <SalePriceStack quote={priceQuote} size="md" align="center" />
          </>
        ) : <p className="mt-3 text-sm font-semibold text-muted">{t('pdp.priceUnavailable')}</p>}
        <BestBundleRange scooter={scooter} className="mt-2 break-words text-sm text-body" />
        {topSpeed != null && <p className="mt-1 text-xs text-body">{topSpeed} km/h</p>}
        {pricingVerified && <p className="mt-1 text-xs font-semibold text-[#3F6B12]">{t('card.emiFrom', { amount: formatINR(emi) })}</p>}
        <div className="mt-auto flex justify-center pt-5">
          <Button to={`/scooters/${scooter.id}`} variant="dealerPrimary" size="sm">
            {t('card.viewMore')}
          </Button>
        </div>
      </div>
    </article>
  );
}
