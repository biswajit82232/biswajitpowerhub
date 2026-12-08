import { bestBundleEstimate, formatPackEstimate } from '@/lib/bundlePresentation';
import { useLocale } from '@/context/LocaleContext';

export function BundleEntryLabel({ pack, className }) {
  const { locale } = useLocale();
  const bn = locale === 'bn';
  return <p className={className}>{bn ? 'শুরু' : 'From'}{pack?.name ? (bn ? ` · ${pack.name} সহ` : ` · with ${pack.name}`) : ''}</p>;
}

export function BestBundleRange({ scooter, className }) {
  const { locale } = useLocale();
  const estimate = bestBundleEstimate(scooter);
  if (!estimate) return null;
  const bn = locale === 'bn';
  return (
    <p className={className} data-best-bundle-range>
      {bn ? 'সর্বোচ্চ আনুমানিক রেঞ্জ' : 'Best estimated range'}:{' '}
      <strong>{formatPackEstimate(estimate, locale)}</strong> {bn ? `${estimate.name} সহ` : `with ${estimate.name}`}
    </p>
  );
}
