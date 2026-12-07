import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { EASE_OUT } from '@/lib/motion';
import { Menu, Phone, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import { SITE, telUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { LogoMark } from '@/components/common/Logo';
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

/**
 * One solid top bar — brand left, links centre, call right.
 * Replaces the floating pill fragments that felt loose on mobile.
 */
export function Navbar() {
  const { site } = useSite();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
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
          <LogoMark size={36} className="!h-9 !w-9 shrink-0 sm:!h-10 sm:!w-10" />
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
            className="tap-target flex h-10 w-10 items-center justify-center rounded-full text-ink ring-1 ring-black/10 lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
            className="overflow-hidden border-t border-black/5 bg-white lg:hidden"
          >
            <div className="container-px flex max-h-[calc(100dvh-4.5rem)] flex-col gap-1 overflow-y-auto py-3 pb-5">
              {PILLS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-2xl px-4 py-3 text-sm font-medium',
                      isActive ? 'bg-ink text-white' : 'text-ink hover:bg-black/[0.04]',
                    )
                  }
                >
                  {t(link.key)}
                </NavLink>
              ))}
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  cn(
                    'rounded-2xl px-4 py-3 text-sm font-medium',
                    isActive ? 'bg-ink text-white' : 'text-ink hover:bg-black/[0.04]',
                  )
                }
              >
                {t('nav.about')}
              </NavLink>
              <NavLink
                to="/accessories"
                className={({ isActive }) =>
                  cn(
                    'rounded-2xl px-4 py-3 text-sm font-medium',
                    isActive ? 'bg-ink text-white' : 'text-ink hover:bg-black/[0.04]',
                  )
                }
              >
                {t('nav.accessories')}
              </NavLink>
              <div className="mt-2 flex items-center justify-between gap-3 px-1">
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
              <p className="mt-2 px-1 text-center text-xs text-muted">
                {site.address.line}, {site.address.pincode}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
