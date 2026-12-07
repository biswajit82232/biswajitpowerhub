import { Link } from 'react-router-dom';
import { useLocale } from '@/context/LocaleContext';
import { offerHeadline, offerLook, offerSupport, presentOffers } from '@/components/offers/offerLook';
import { cn } from '@/lib/utils';
import { OfferPhoto } from '@/components/offers/OfferPhoto';

/** Every active offer, side by side. Nothing is hidden behind a rotator. */
export function OfferSpotlight({ offers, layout = 'row', includeSales = false }) {
  const { t } = useLocale();
  const list = presentOffers(offers, { includeSales });
  if (!list.length) return null;

  return (
    <ul
      className={cn(
        layout === 'grid'
          ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'
          : 'flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
      )}
      aria-label={t('off.active')}
    >
      {list.map((offer) => {
        const look = offerLook(offer, t);
        const Icon = look.Icon;
        const headline = offerHeadline(offer, t);
        const title = offerSupport(offer);
        return (
          <li
            key={offer.id}
            className={cn(
              layout === 'row' && 'w-[calc(100%-0.85rem)] shrink-0 snap-start sm:w-auto sm:min-w-[18rem] sm:flex-1',
            )}
          >
            <Link
              to={`/offers?offer=${encodeURIComponent(offer.id)}`}
              className={cn(
                'flex h-full min-h-[7.5rem] flex-col justify-between rounded-lg p-3.5 transition hover:ring-navy/30',
                look.card,
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-semibold tracking-wide text-muted">
                  {look.eyebrow}
                </span>
                {look.chip ? (
                  <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide', look.chipClass)}>
                    {look.chip}
                  </span>
                ) : null}
              </span>
              <span className="mt-3 flex min-w-0 items-end gap-2">
                <OfferPhoto
                  url={offer.imageUrl}
                  Icon={Icon}
                  label={look.isFree ? 'Free gift photo' : 'Offer image'}
                  className="h-12 w-12 rounded-lg ring-1 ring-black/5"
                  iconClassName="h-5 w-5"
                />
                <span className="min-w-0">
                  <span className="block font-display text-lg font-black leading-tight">{headline}</span>
                  {title ? (
                    <span className="mt-0.5 line-clamp-2 block text-xs font-semibold text-body">{title}</span>
                  ) : null}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
