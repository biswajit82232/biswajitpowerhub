import { Link } from 'react-router-dom';
import { useLocale } from '@/context/LocaleContext';
import { offerHeadline, offerLook, offerSupport, presentOffers } from '@/components/offers/offerLook';
import { cn } from '@/lib/utils';
import { OfferPhoto } from '@/components/offers/OfferPhoto';
import { OfferRibbon } from '@/components/offers/OfferRibbon';
import { usePublicOffers } from '@/hooks/usePublicOffers';

/** Every active offer, side by side. Nothing is hidden behind a rotator. */
export function OfferSpotlight({ offers, layout = 'row', includeSales = false }) {
  const { t } = useLocale();
  const active = usePublicOffers(offers);
  const list = presentOffers(active, { includeSales });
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
                'flex h-full min-h-0 flex-col justify-between overflow-hidden rounded-lg p-2.5 transition hover:ring-navy/30 sm:p-3',
                look.card,
              )}
            >
              <span className="flex flex-wrap items-start justify-between gap-2">
                <OfferRibbon offer={offer} className="w-full rounded-md" />
                <span className="text-[10px] font-semibold tracking-wide text-muted">
                  {look.eyebrow}
                </span>
                {look.chip ? (
                  <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide', look.chipClass)}>
                    {look.chip}
                  </span>
                ) : null}
              </span>
              <span className="mt-2 flex min-w-0 items-center gap-2">
                <OfferPhoto
                  url={offer.imageUrl}
                  Icon={Icon}
                  label={look.isFree ? 'Free gift photo' : 'Offer image'}
                  className="h-12 w-12 rounded-lg ring-1 ring-black/5"
                  iconClassName="h-5 w-5"
                />
                <span className="min-w-0">
                  <span className="block font-display text-base font-bold leading-tight [overflow-wrap:anywhere]">{headline}</span>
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
