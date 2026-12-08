import { hasOfferDiscount } from '@/lib/offerPresentation';
import { useLocale } from '@/context/LocaleContext';
import './publicOffers.css';

export function OfferRibbon({ offer, className = '' }) {
  const { t } = useLocale();
  if (!hasOfferDiscount(offer)) return null;
  return (
    <span className={`public-discount-ribbon ${className}`}>
      {offer.kind === 'scooter_sale' ? t('off.saleOn') : t('off.special')}
    </span>
  );
}
