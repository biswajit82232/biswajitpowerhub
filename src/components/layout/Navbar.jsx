import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, Phone, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import { SITE, telUrl } from '@/config/site';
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
  PILLS[0],
  { to: '/offers', key: 'short.offers' },
  PILLS[2],
  PILLS[4],
  PILLS[5],
  PILLS[3],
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
  const bn = locale === 'bn';
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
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
            <span className="block break-normal font-display text-[clamp(0.75rem,4.1vw,0.95rem)] font-normal tracking-tight sm:text-lg">
              Biswajit <span className="text-[#3F6B12]">Power Hub</span>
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
        aria-label={bn ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
        hidden={!open}
        className="mobile-menu-panel border-t border-sky-100 lg:hidden"
      >
        <div className="container-px max-h-[calc(100dvh-4.5rem)] overflow-y-auto py-3 pb-4">
          <div className="grid grid-cols-2 gap-2">
            {MOBILE_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'mobile-menu-link flex min-h-12 min-w-0 items-center justify-between gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold',
                    isActive ? 'bg-sky-100 text-heading' : 'bg-white text-ink hover:bg-sky-50',
                  )
                }
              >
                <span className="hyphens-auto" style={{ overflowWrap: 'anywhere' }}>{t(link.key)}</span>
                <ArrowUpRight size={14} aria-hidden="true" className="shrink-0 text-[#316a78]" />
              </NavLink>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <LanguageToggle compact />
            <Button
              variant="dealerPrimary"
              href={telUrl(undefined, site)}
              target="_self"
              icon={Phone}
              className="flex-1"
              onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'mobile-menu' })}
            >
              {t('cta.callUs')}
            </Button>
          </div>
        </div>
      </nav>
    </header>
  );
}
