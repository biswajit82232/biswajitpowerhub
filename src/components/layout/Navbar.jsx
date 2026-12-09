import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Repeat2, ArrowUpRight, Bike, CalendarDays, MapPin, Menu, Phone, Tag, Wallet, Wrench, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import { SITE, telUrl, whatsappUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { trackEvent, EVENT } from '@/lib/tracking';
import { cn } from '@/lib/utils';
import { EXCHANGE_PATH, exchangeCopy } from '@/data/exchangePage';
import './premiumMobileMenu.css';
import './storefrontAccents.css';

const PILLS = [
  { to: '/scooters', key: 'nav.scooters' },
  { to: '/compare', key: 'nav.compare' },
  { to: '/test-ride-berhampore', key: 'nav.testRide' },
  { to: '/contact', key: 'nav.showroom' },
  { to: '/service', key: 'nav.service' },
  { to: '/finance', key: 'nav.finance' },
];

const MOBILE_LINKS = [
  { ...PILLS[0], icon: Bike },
  { to: '/offers', key: 'short.offers', icon: Tag },
  { to: EXCHANGE_PATH, en: exchangeCopy('en').short, bn: exchangeCopy('bn').short, icon: Repeat2 },
  { to: '/finance', en: 'Finance & EMI', bn: 'ফিন্যান্স ও ইএমআই', icon: Wallet },
  { to: '/accessories', key: 'acc.h1', icon: Wrench },
  { ...PILLS[4], icon: Wrench },
  { to: '/contact', en: 'Visit Showroom', bn: 'শোরুমে আসুন', icon: MapPin },
];

/**
 * One solid top bar — brand left, links centre, call right.
 * Replaces the floating pill fragments that felt loose on mobile.
 */
export function Navbar() {
  const { site } = useSite();
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);
  const mobileMenu = useRef(null);
  const bn = locale === 'bn';
  const location = useLocation();
  const closeMenu = () => {
    setOpen(false);
    menuButton.current?.focus();
  };
  const closeFromNavigation = (to) => {
    setOpen(false);
    if (location.pathname === to) menuButton.current?.focus();
  };

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnResize = () => {
      if (desktop.matches) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        menuButton.current?.focus();
      }
      if (event.key !== 'Tab') return;
      const trigger = menuButton.current;
      const items = [...(mobileMenu.current?.querySelectorAll('a[href], button:not([disabled])') || [])].filter((item) => item.getClientRects().length);
      if (!trigger || !items?.length) return;
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === trigger) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        trigger.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    desktop.addEventListener('change', closeOnResize);
    return () => {
      window.removeEventListener('keydown', handleKey);
      desktop.removeEventListener('change', closeOnResize);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-black/5 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="container-px showroom-header-bar flex h-[3.75rem] items-center justify-between gap-1 sm:h-16 sm:gap-3">
        <Link
          to="/"
          className="showroom-header-brand inline-flex min-w-0 items-center gap-1.5 text-ink sm:gap-2.5"
          aria-label={SITE.name}
        >
          {/* Crop only the blank margins of the owner’s original square artwork. */}
          <svg className="header-wide-mark mix-blend-multiply" viewBox="158 406 969 402" aria-hidden="true" focusable="false">
            <image href="/header-owner-mark.webp" width="1254" height="1254" />
          </svg>
          <span className="min-w-0 max-w-full leading-tight">
            <span data-brand-wordmark className="block break-words font-display text-[clamp(0.8rem,3.6vw,0.92rem)] font-bold tracking-[0.045em] sm:text-base">
              BISWAJIT <span className="text-[#3F6B12]">POWER HUB</span>
            </span>
            <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-muted sm:block">
              Berhampore
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {PILLS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3 py-2 text-[13px] font-medium transition-colors xl:px-3.5',
                  isActive ? 'bg-ink text-white' : 'text-ink/80 hover:bg-black/[0.04] hover:text-ink',
                )
              }
            >
              {t(link.key)}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <LanguageToggle compact className="hidden border-0 bg-transparent sm:inline-flex" />
          <div className="flex items-center lg:hidden">
            <a
              href={telUrl(undefined, site)}
              aria-label={t('cta.callShowroom')}
              data-mobile-header-contact="call"
              className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700"
              onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'mobile-header' })}
            >
              <span className="grid size-8 place-items-center rounded-full bg-sky-100 text-sky-900">
                <Phone size={16} aria-hidden="true" />
              </span>
            </a>
            <a
              href={whatsappUrl(undefined, site)}
              aria-label={t('contact.chatWa')}
              data-mobile-header-contact="whatsapp"
              target="_blank"
              rel="noopener noreferrer"
              className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
              onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'mobile-header' })}
            >
              <span className="grid size-8 place-items-center rounded-full bg-emerald-100 text-emerald-900">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false">
                  <path d="M8.6 7.8c-.22 0-.57.09-.87.42-.3.33-1.14 1.12-1.14 2.73 0 1.62 1.17 3.18 1.33 3.4.16.22 2.3 3.51 5.57 4.93.78.34 1.39.55 1.87.7.78.25 1.49.22 2.05.13.63-.1 1.93-.79 2.2-1.56.27-.76.27-1.42.19-1.56-.08-.14-.3-.22-.63-.38-.33-.17-1.93-.95-2.23-1.06-.3-.11-.52-.17-.74.16-.22.33-.85 1.07-1.04 1.29-.19.22-.38.25-.71.08-.33-.16-1.38-.51-2.63-1.63-.98-.87-1.64-1.95-1.83-2.28-.19-.33-.02-.51.14-.67.15-.15.33-.38.49-.57.17-.19.22-.33.33-.55.11-.22.06-.41-.03-.57-.08-.16-.74-1.79-1.01-2.45-.27-.64-.54-.55-.74-.56H8.6Z" transform="translate(2.5 2.1) scale(.74)"/>
                  <path d="M12 2a10 10 0 0 0-8.68 14.96L2 22l5.2-1.3A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.2 15.25l-.32-.19-2.93.73.77-2.86-.21-.34A8.2 8.2 0 0 1 12 3.8Z"/>
                </svg>
              </span>
            </a>
          </div>
          <Button
            variant="dealerPrimary"
            size="sm"
            href={telUrl(undefined, site)}
            target="_self"
            icon={Phone}
            className="hidden !h-10 lg:inline-flex"
            onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'navbar' })}
          >
            {t('cta.call')}
          </Button>
          <button
            type="button"
            ref={menuButton}
            className="showroom-menu-trigger tap-target flex size-11 items-center justify-center rounded-xl text-ink ring-1 ring-sky-200 lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? (bn ? 'মেনু বন্ধ করুন' : 'Close menu') : (bn ? 'মেনু খুলুন' : 'Open menu')}
            aria-expanded={open}
            aria-controls="showroom-mobile-menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && <div aria-hidden="true" className="showroom-menu-scrim lg:hidden" onClick={closeMenu} />}
      <nav
        id="showroom-mobile-menu"
        ref={mobileMenu}
        aria-label={bn ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
        hidden={!open}
        className="showroom-menu-panel relative border-t border-sky-100 lg:hidden"
      >
        <div className="container-px max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-y-contain pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-lg">
            <div className="premium-menu-intro">
              <p className="text-[10px] font-bold tracking-[0.17em] text-teal-900">
                {bn ? 'চুনাখালি শোরুম' : 'THE CHUNAKHALI SHOWROOM'}
              </p>
              <p className="premium-menu-title">
                {bn ? 'আপনার পরের রাইড বেছে নিন' : 'Find your next ride'}
              </p>
              <svg className="premium-menu-arrow" viewBox="0 0 66 57" fill="none" aria-hidden="true" focusable="false">
                <path pathLength="1" d="M57 5C61 16 52 31 24 41M38 42l-15 2 6-13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <ul className="divide-y divide-[#c9e3e9] border-y border-[#c9e3e9]" role="list">
              {MOBILE_LINKS.map(({ to, key, en, bn: bengali, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={() => closeFromNavigation(to)}
                    className={({ isActive }) => cn(
                      'flex min-h-11 min-w-0 items-center gap-3 px-2 py-1.5 text-sm font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-800 motion-safe:transition-colors',
                      isActive ? 'bg-teal-50 text-teal-950' : 'hover:bg-sky-50',
                    )}
                  >
                    <Icon size={17} aria-hidden="true" className="shrink-0 text-teal-800" />
                    <span className="min-w-0 flex-1 break-words">{key ? t(key) : bn ? bengali : en}</span>
                    <ArrowUpRight size={15} aria-hidden="true" className="shrink-0 text-teal-800" />
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Link to="/test-ride-berhampore" onClick={() => closeFromNavigation('/test-ride-berhampore')} className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full bg-teal-900 px-3 py-2 text-[13px] font-bold text-white outline-offset-2 hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-900">
                <CalendarDays size={16} aria-hidden="true" className="shrink-0" />
                {bn ? 'ফ্রি টেস্ট রাইড বুক করুন' : 'Book a Free Test Ride'}
              </Link>
              <a href={site.maps?.link || SITE.maps.link} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: 'mobile-menu' })} className="inline-flex min-h-11 min-w-0 items-center gap-1 rounded-full px-2 py-2 text-[13px] font-semibold text-teal-900 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-900">
                <MapPin size={16} aria-hidden="true" className="shrink-0" />
                {bn ? 'দিকনির্দেশ' : 'Get Directions'}
              </a>
            </div>
            <div className="mt-1.5 flex justify-end sm:hidden">
              <LanguageToggle compact className="[&_button]:min-h-11 [&_button]:min-w-11" />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
