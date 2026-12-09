import { Gift, Tag, Copy, Check, MessageCircle, Phone, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Section } from '@/components/common/Section';
import { Reveal } from '@/components/common/Reveal';
import Button from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingRegion } from '@/components/ui/Loading';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { buildVerifiedOfferRows } from '@/lib/catalogCopy';
import { telUrl, whatsappUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { cn, formatINR } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { offerHeadline, offerLook, offerSupport, presentOffers } from '@/components/offers/offerLook';
import { askPriceMessage } from '@/lib/whatsappLinks';
import { OfferPhoto } from '@/components/offers/OfferPhoto';
import { OfferRibbon } from '@/components/offers/OfferRibbon';
import { hasOfferDiscount, offerMotionLabel } from '@/lib/offerPresentation';
import { usePublicOffers } from '@/hooks/usePublicOffers';

function offerWhatsappMessage(offer, site, locale) {
  const isFree = offer.kind === 'free_with_purchase';
  if (offer.kind === 'scooter_sale') {
    return askPriceMessage({ offerTitle: offer.title, locale });
  }
  if (isFree) {
    return `Hi ${site.name}, I'd like the free gift "${offer.title}" (${offer.discountText}) with my scooter purchase.`;
  }
  if (offer.promoCode) {
    return `Hi ${site.name}, I'd like to claim the offer "${offer.title}" (${offer.discountText}). Promo code: ${offer.promoCode}`;
  }
  return `Hi ${site.name}, I'd like to know more about the offer "${offer.title}" — ${offer.discountText}.`;
}

function OfferDetailsModal({ offer, site, open, onClose }) {
  const { t, locale } = useLocale();
  const [copied, setCopied] = useState(false);
  if (!offer) return null;

  const isFree = offer.kind === 'free_with_purchase';
  const isSale = offer.kind === 'scooter_sale';
  const waMsg = offerWhatsappMessage(offer, site, locale);

  const onCopy = async () => {
    if (!offer.promoCode) return;
    try {
      await navigator.clipboard.writeText(offer.promoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {
      /* ignore */
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t('off.details')} size="md" centered>
      <div className="space-y-4">
        <OfferRibbon offer={offer} className="public-discount-static rounded-lg" />
        {(offer.imageUrl || isFree || isSale) ? (
          <OfferPhoto
            url={offer.imageUrl}
            Icon={isSale ? Star : isFree ? Gift : Tag}
            label={isFree ? 'Free gift photo' : 'Offer image'}
            className="mx-auto rounded-2xl ring-1 ring-line"
            photoClassName="max-h-[56vh] max-w-full"
            placeholderClassName="h-32 w-full sm:h-44"
            iconClassName="h-9 w-9"
          />
        ) : null}

        <div className="text-center">
          {isSale ? null : isFree ? (
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800">
              {t('off.freeGift')}
            </p>
          ) : (
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-600">
              {t('off.special')}
            </p>
          )}
          <h3 className="mt-1 font-display text-2xl font-normal tracking-tight text-ink">
            {offerHeadline(offer, t)}
          </h3>
          {offerSupport(offer) ? (
            <p className="mt-1 text-base font-semibold text-heading">{offerSupport(offer)}</p>
          ) : null}
          {offer.description ? (
            <p className="mt-3 text-sm leading-relaxed text-body">{offer.description}</p>
          ) : null}
        </div>

        {isSale ? <SaleModelPrices offer={offer} /> : null}

        {offer.promoCode ? (
          <button
            type="button"
            onClick={onCopy}
            className="mx-auto flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-bold tracking-tight text-brand-700 ring-1 ring-brand-100"
          >
            <Tag className="h-4 w-4" />
            {t('home.code')} {offer.promoCode}
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4 opacity-60" />}
          </button>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            href={whatsappUrl(waMsg, site)}
            variant="whatsapp"
            fullWidth
            icon={MessageCircle}
            onClick={() =>
              trackEvent(EVENT.WHATSAPP_CLICK, {
                from: 'offer-details',
                offerId: offer.id,
                kind: offer.kind,
              })
            }
          >
            WhatsApp to claim
          </Button>
          <Button
            href={telUrl(undefined, site)}
            target="_self"
            variant="dealerPrimary"
            fullWidth
            icon={Phone}
            onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'offer-details', offerId: offer.id })}
          >
            Call showroom
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function SaleModelPrices({ offer }) {
  const { data: scooters } = useAsync(() => getScooters(), []);
  useSaleOffers();
  const ids = new Set(offer.scooterIds || []);
  const selected = buildVerifiedOfferRows(
    (scooters || []).filter((scooter) => ids.has(String(scooter.id))),
    [offer],
  );
  if (!selected.length) return null;
  return (
    <ul className="space-y-2 text-left">
      {selected.map(({ scooter, quote }) => {
        return (
          <li key={scooter.id} className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-3 py-2 ring-1 ring-red-100">
            <span className="font-semibold text-heading">{scooter.name}</span>
            <span className="text-right">
              <span className="block text-xs text-muted line-through">{formatINR(quote.list)}</span>
              <span className="block font-display text-lg font-extrabold text-red-600">{formatINR(quote.sale)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function OfferBanner({ offer, site, onOpen }) {
  const { t, locale } = useLocale();
  const look = offerLook(offer, t);
  const headline = offerHeadline(offer, t);
  const support = offerSupport(offer);
  const waMsg = offerWhatsappMessage(offer, site, locale);
  const Icon = look.Icon;

  return (
    <div className={cn('relative flex min-h-[4.75rem] items-stretch overflow-hidden rounded-lg', look.card)}>
      <button
        type="button"
        onClick={() => onOpen(offer)}
        className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 pr-2 text-left sm:pl-5"
      >
        <span className="sr-only">View details: </span>
        <OfferPhoto
          url={offer.imageUrl}
          Icon={Icon}
          label={look.isFree ? 'Free gift photo' : 'Offer image'}
          className="rounded-lg ring-1 ring-line"
          iconClassName="h-5 w-5"
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[10px] font-semibold tracking-wide text-muted">
              {look.isFree ? t('off.freeChip') : look.eyebrow}
            </span>
            {offer.promoCode ? (
              <span className={cn('max-w-[7rem] shrink-0 truncate rounded-full px-2 py-0.5 text-[10px] font-black uppercase', look.chipClass)}>
                {offer.promoCode}
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 line-clamp-2 block font-display text-base font-black leading-tight sm:text-lg">
            {headline}
          </span>
          {support ? (
            <span className="mt-0.5 line-clamp-1 block text-xs font-semibold text-body">{support}</span>
          ) : null}
        </span>
      </button>
      <a
        href={whatsappUrl(waMsg, site)}
        target="_blank"
        rel="noopener noreferrer"
        className="my-auto mr-3 inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#F6F7F4] px-3 text-[11px] font-medium text-ink"
        onClick={() =>
          trackEvent(EVENT.WHATSAPP_CLICK, {
            from: 'promo-banner',
            offerId: offer.id,
            kind: offer.kind,
          })
        }
      >
        <MessageCircle className="h-3.5 w-3.5" aria-hidden />
        {look.isFree ? t('off.ask') : t('off.claim')}
      </a>
    </div>
  );
}

function OfferStrip({ offer, site, onOpen }) {
  const { t, locale } = useLocale();
  const [copied, setCopied] = useState(false);
  const look = offerLook(offer, t);
  const { isFree, isSale } = look;
  const headline = offerHeadline(offer, t);
  const support = offerSupport(offer);
  const waMsg = offerWhatsappMessage(offer, site, locale);

  const onCopy = async () => {
    if (!offer.promoCode) return;
    try {
      await navigator.clipboard.writeText(offer.promoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {
      /* ignore */
    }
  };

  const Icon = look.Icon;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-inset ring-line">
      <OfferRibbon offer={offer} />
      <button
        type="button"
        onClick={() => onOpen(offer)}
        className="flex w-full flex-1 flex-col gap-2 px-3 pb-3 pt-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] sm:px-4"
      >
        <span className="sr-only">View details: </span>
        <span className="flex flex-wrap items-start justify-between gap-2">
          <span className="text-[10px] font-semibold tracking-wide text-muted">
            {look.eyebrow}
          </span>
          {look.chip ? (
            <span className={cn('max-w-full break-all rounded-full px-2 py-0.5 text-[10px] font-black uppercase', look.chipClass)}>
              {look.chip}
            </span>
          ) : null}
        </span>
        <span className="flex w-full items-start gap-3">
          <OfferPhoto
            url={offer.imageUrl}
            Icon={Icon}
            label={look.isFree ? 'Free gift photo' : 'Offer image'}
            className="rounded-lg"
            photoClassName="max-h-16 max-w-16 sm:max-h-20 sm:max-w-20"
            placeholderClassName="h-16 w-16 sm:h-20 sm:w-20"
            iconClassName="h-6 w-6"
          />
          <span className="min-w-0">
            <span className="block font-display text-lg font-bold leading-tight [overflow-wrap:anywhere] sm:text-xl">{headline}</span>
            {support ? (
              <span className="mt-1 block text-sm font-semibold text-body">{support}</span>
            ) : null}
          </span>
        </span>
      </button>
      {offer.description ? (
        <p className="line-clamp-3 px-4 py-3 text-sm leading-snug text-body">{offer.description}</p>
      ) : null}

      <div
        className={cn(
          'flex flex-wrap items-center gap-2 border-t px-3 py-2.5 sm:gap-2.5 sm:px-4',
          hasOfferDiscount(offer) ? 'border-red-100 bg-red-50/80' : 'border-line bg-surface-alt/60',
        )}
      >
        {offer.promoCode ? (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 text-[11px] font-black uppercase tracking-wider text-brand-700 ring-1 ring-brand-100 sm:h-10 sm:px-3 sm:text-xs"
            aria-label={`Copy promo code ${offer.promoCode}`}
          >
            <Tag className="h-3.5 w-3.5" />
            {offer.promoCode}
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 opacity-60" />}
          </button>
        ) : null}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-9 !px-3 text-[11px] sm:h-10 sm:!px-3.5 sm:text-xs"
          onClick={() => onOpen(offer)}
        >
          {t('home.details')}
        </Button>

        <Button
          href={whatsappUrl(waMsg, site)}
          variant={isFree || isSale ? 'dealerPrimary' : 'whatsapp'}
          size="sm"
          icon={MessageCircle}
          className="ml-auto h-9 !px-3 text-[11px] sm:h-10 sm:!px-3.5 sm:text-xs"
          onClick={() =>
            trackEvent(EVENT.WHATSAPP_CLICK, {
              from: 'promo-offer',
              offerId: offer.id,
              kind: offer.kind,
            })
          }
        >
          {isSale ? t('off.askPrice') : isFree ? t('off.ask') : t('off.claim')}
        </Button>
      </div>
    </article>
  );
}

/**
 * @param {{ compact?: boolean; showEmpty?: boolean }} props
 * compact — tighter spacing for Home; showEmpty — message when no active offers (/offers page)
 * On Home (compact), renders nothing when there are no offers — no dead promo strip.
 */
export function PromotionalOffers({ compact = false, showEmpty = false }) {
  const { site } = useSite();
  const { t, locale } = useLocale();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(search);
  const { offers, loading, refresh } = useSaleOffers();
  useEffect(() => {
    // Visitors can reach this route long after the storefront provider loaded.
    void refresh();
  }, [refresh]);
  const activeOffers = usePublicOffers(offers);
  const [pauseMotion, setPauseMotion] = useState(false);
  const visibleOffers = presentOffers(activeOffers, { includeSales: true });
  const selected = visibleOffers.find((offer) => String(offer.id) === searchParams.get('offer'));

  const openOffer = (offer) => {
    if (!offer) return;
    const next = new URLSearchParams(searchParams);
    next.set('offer', String(offer.id));
    navigate({ pathname, search: next.toString(), hash }, { replace: true, preventScrollReset: true });
  };

  const closeOffer = () => {
    if (searchParams.get('offer')) {
      const next = new URLSearchParams(searchParams);
      next.delete('offer');
      navigate({ pathname, search: next.toString(), hash }, { replace: true, preventScrollReset: true });
    }
  };

  if (loading) {
    if (compact) {
      return (
        <section id="offers" className="py-3" aria-hidden>
          <Skeleton className="h-[4.75rem] sm:mx-auto sm:h-20 sm:max-w-content sm:rounded-2xl" />
        </section>
      );
    }
    return (
      <Section id="offers" className="py-8 sm:py-10">
        <LoadingRegion label="Loading offers">
          <div className="space-y-2 sm:space-y-4">
          <Skeleton className="h-14 w-full sm:h-24" />
            {showEmpty ? <Skeleton className="h-14 w-full sm:h-24" /> : null}
          </div>
        </LoadingRegion>
      </Section>
    );
  }

  if (!visibleOffers.length) {
    if (!showEmpty || compact) return null;
    return (
      <Section id="offers">
        <EmptyState
          icon={Tag}
          title={t('off.empty')}
          description={t('off.emptyD')}
        />
      </Section>
    );
  }

  if (compact) {
    return (
      <section id="offers" className="scroll-mt-[var(--header-offset)] bg-white py-3 sm:py-5">
        <div className="container-px">
          <h2 className="dealer-section-title mb-3">
            {t('off.active')}
          </h2>
        </div>
        <div className="flex flex-col gap-2 sm:mx-auto sm:w-full sm:max-w-content sm:gap-3 sm:px-6 lg:px-8">
          {visibleOffers.map((offer) => (
            <OfferBanner key={offer.id} offer={offer} site={site} onOpen={openOffer} />
          ))}
        </div>
        <OfferDetailsModal
          offer={selected}
          site={site}
          open={!!selected}
          onClose={closeOffer}
        />
      </section>
    );
  }

  return (
    <Section id="offers" className="scroll-mt-[var(--header-offset)] py-5 sm:py-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
        <h2 className="dealer-section-title !text-left text-lg sm:text-inherit">{t('off.active')}</h2>
        {visibleOffers.some(hasOfferDiscount) && (
          <button
            type="button"
            onClick={() => setPauseMotion((paused) => !paused)}
            aria-pressed={pauseMotion}
            className="min-h-11 rounded-lg px-2 text-xs font-semibold text-body hover:bg-surface-alt motion-reduce:hidden forced-colors:hidden"
          >
            {offerMotionLabel(locale)}
          </button>
        )}
      </div>
      <div data-offer-motion={pauseMotion ? 'paused' : undefined} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visibleOffers.map((offer, i) => (
          <Reveal key={offer.id} delay={i * 0.04}>
            <OfferStrip offer={offer} site={site} onOpen={openOffer} />
          </Reveal>
        ))}
      </div>

      <OfferDetailsModal
        offer={selected}
        site={site}
        open={!!selected}
        onClose={closeOffer}
      />
    </Section>
  );
}
