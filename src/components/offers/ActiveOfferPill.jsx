import { useEffect, useState } from 'react';
import { Tag, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useSaleOffers } from '@/context/SaleOffersContext';
import { useLocale } from '@/context/LocaleContext';
import { usePublicOffers } from '@/hooks/usePublicOffers';
import './publicOffers.css';

const SESSION_KEY = 'bph-dismissed-active-offers-pill';

function readDismissed() {
  try { return sessionStorage.getItem(SESSION_KEY) || ''; } catch { return ''; }
}

export function ActiveOfferPill() {
  const { pathname } = useLocation();
  const { t } = useLocale();
  const { offers } = useSaleOffers();
  const live = usePublicOffers(offers);
  const key = live.map((offer) => String(offer.id)).sort().join('|');
  const [dismissed, setDismissed] = useState(readDismissed);
  const [hasScrolled, setHasScrolled] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    if (!key) return undefined;
    const update = () => setHasScrolled(window.scrollY > 280);
    update();
    window.addEventListener('scroll', update, { passive: true });
    const footer = document.querySelector('.public-site footer');
    const observer = footer && typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting))
      : null;
    if (observer) observer.observe(footer);
    return () => {
      window.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, [key]);

  if (!key || dismissed === key || !hasScrolled || footerVisible ||
    /^\/(?:offers|test-ride-berhampore|service|contact|sales-terms)(?:\/|$)/.test(pathname)) return null;

  function dismiss() {
    setDismissed(key);
    try { sessionStorage.setItem(SESSION_KEY, key); } catch { /* session state still works */ }
  }

  return (
    <aside
      aria-label={t('off.onEveryPage')}
      className="public-offer-pill fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] right-[max(0.5rem,env(safe-area-inset-right))] z-30 flex max-w-[calc(100%-1rem)] items-center overflow-hidden rounded-full border border-line bg-surface text-heading shadow-soft print:hidden"
    >
      <Link to="/offers#offers" className="inline-flex min-h-11 min-w-0 items-center gap-1.5 px-3 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-700">
        <Tag size={14} aria-hidden="true" className="shrink-0" /> {t('off.onEveryPage')}
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t('prompt.close')}
        className="inline-flex size-11 shrink-0 items-center justify-center border-l border-line hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-700"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </aside>
  );
}
