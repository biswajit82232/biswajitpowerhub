import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bike, CalendarDays, ChevronRight, Handshake, Images, Info, MapPin, Menu, MessageCircle, Phone, Tag, Wallet, Wrench, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import { SITE, telUrl, whatsappUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { trackEvent, EVENT } from '@/lib/tracking';
import { cn } from '@/lib/utils';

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
  { to: '/accessories', key: 'acc.h1', icon: Wrench },
  { to: '/offers', key: 'short.offers', icon: Tag },
  { ...PILLS[5], icon: Wallet },
  { ...PILLS[4], icon: Wrench },
  { to: '/wholesale', en: 'Wholesale', bn: 'পাইকারি', icon: Handshake },
  { to: '/gallery', key: 'gallery.title', icon: Images },
  { to: '/about', en: 'About Us', bn: 'আমাদের কথা', icon: Info },
];

const MOBILE_ACTION_CLASS =
  'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-sky-200 bg-white px-3 py-1.5 text-[13px] font-semibold leading-snug text-slate-900 hover:bg-sky-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-safe:transition-colors';

function MobileAction({ icon: Icon, label, ...props }) {
  return (
    <a {...props} className={MOBILE_ACTION_CLASS}>
      <Icon size={16} aria-hidden="true" className="shrink-0 text-sky-800" />
      <span className="min-w-0 break-words">{label}</span>
    </a>
  );
}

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
      const items = mobileMenu.current?.querySelectorAll('a[href], button:not([disabled])');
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
      <div className="container-px flex h-[3.75rem] items-center justify-between gap-3 sm:h-16">
        <Link
          to="/"
          className="inline-flex min-w-0 items-center gap-2.5 text-ink"
          aria-label={SITE.name}
        >
          {/* Crop only the blank margins of the owner’s original square artwork. */}
          <svg className="header-wide-mark mix-blend-multiply" viewBox="158 406 969 402" aria-hidden="true" focusable="false">
            <image href="/header-owner-mark.webp" width="1254" height="1254" />
          </svg>
          <span className="min-w-0 max-w-full leading-tight">
            <span data-brand-wordmark className="block whitespace-nowrap font-display text-[clamp(0.8rem,3.6vw,0.92rem)] font-bold tracking-[0.045em] sm:text-base">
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageToggle compact className="hidden border-0 bg-transparent sm:inline-flex" />
          <Button
            variant="dealerPrimary"
            size="sm"
            href={telUrl(undefined, site)}
            target="_self"
            icon={Phone}
            className="hidden !h-10 sm:inline-flex"
            onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'navbar' })}
          >
            {t('cta.call')}
          </Button>
          <button
            type="button"
            ref={menuButton}
            className="tap-target flex h-10 w-10 items-center justify-center rounded-full text-ink ring-1 ring-black/10 lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? (bn ? 'মেনু বন্ধ করুন' : 'Close menu') : (bn ? 'মেনু খুলুন' : 'Open menu')}
            aria-expanded={open}
            aria-controls="showroom-mobile-menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <nav
        id="showroom-mobile-menu"
        ref={mobileMenu}
        aria-label={bn ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
        hidden={!open}
        className="border-t border-sky-100 bg-gradient-to-b from-white via-white to-sky-50 lg:hidden"
      >
        <div className="container-px max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-y-contain pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="mb-1 px-1 text-xs font-semibold tracking-wide text-slate-600">
            {bn ? 'শোরুম ঘুরে দেখুন' : 'Explore the showroom'}
          </p>
          <ul className="divide-y divide-sky-100" role="list">
            {MOBILE_LINKS.map(({ to, key, en, bn: bengali, icon: Icon }) => (
              <li key={to} className="min-w-0">
                <NavLink
                  to={to}
                  onClick={() => closeFromNavigation(to)}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 min-w-0 items-center gap-3 rounded-lg px-1.5 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-700 motion-safe:transition-colors sm:px-2',
                      isActive ? 'bg-sky-50 text-sky-950' : 'text-ink hover:bg-sky-50',
                    )
                  }
                >
                  <Icon size={16} aria-hidden="true" className="shrink-0 text-sky-800" />
                  <span className="min-w-0 flex-1 break-words">{key ? t(key) : bn ? bengali : en}</span>
                  <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-slate-500" />
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-sky-200 pt-3">
            <p id="mobile-menu-actions" className="mb-2 text-xs font-semibold text-slate-700">
              {bn ? 'শোরুমের সঙ্গে যোগাযোগ' : 'Showroom quick actions'}
            </p>
            <div className="flex flex-wrap gap-x-2 gap-y-1.5" role="group" aria-labelledby="mobile-menu-actions">
              <MobileAction icon={Phone} label={t('cta.callShowroom')} href={telUrl(undefined, site)}
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'mobile-menu' })} />
              <MobileAction icon={MessageCircle} label={t('cta.whatsapp')} href={whatsappUrl(undefined, site)}
                target="_blank" rel="noopener noreferrer"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'mobile-menu' })} />
              <MobileAction icon={MapPin} label={bn ? 'দিকনির্দেশ' : 'Get Directions'} href={site.maps?.link || SITE.maps.link}
                target="_blank" rel="noopener noreferrer"
                onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: 'mobile-menu' })} />
              <Link to="/test-ride-berhampore" onClick={() => closeFromNavigation('/test-ride-berhampore')} className={MOBILE_ACTION_CLASS}>
                <CalendarDays size={16} aria-hidden="true" className="shrink-0 text-sky-800" />
                <span className="min-w-0 break-words">{t('cta.testRide')}</span>
              </Link>
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <LanguageToggle compact className="[&_button]:min-h-11 [&_button]:min-w-11" />
          </div>
        </div>
      </nav>
    </header>
  );
}
