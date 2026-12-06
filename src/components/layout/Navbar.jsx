import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { EASE_OUT } from '@/lib/motion';
import { MapPin, Menu, Phone, X } from 'lucide-react';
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
  { to: '/about', key: 'nav.about' },
];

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
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-2 pt-[max(0.6rem,env(safe-area-inset-top))] sm:px-3">
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3.5 text-sm font-semibold tracking-tight text-ink shadow-soft ring-1 ring-black/5 sm:h-12 sm:pr-5"
          aria-label={SITE.name}
        >
          <LogoMark size={36} className="!h-9 !w-9 sm:!h-10 sm:!w-10" />
          <span className="max-sm:sr-only">
            Biswajit <span className="text-[#3F6B12]">Power Hub</span>
          </span>
          <span className="font-display tracking-tight sm:hidden" aria-hidden>
            BPH
          </span>
        </Link>

        <nav
          className="pointer-events-auto absolute left-1/2 top-[max(0.6rem,env(safe-area-inset-top))] hidden -translate-x-1/2 items-center rounded-full bg-white/95 p-1 shadow-soft ring-1 ring-black/5 lg:flex"
          aria-label="Primary"
        >
          {PILLS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className="relative whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium xl:px-3.5"
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-ink"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  ) : null}
                  <span className={cn('relative z-10', isActive ? 'text-white' : 'text-ink')}>{t(link.key)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="pointer-events-auto hidden items-center gap-1 rounded-full bg-white py-1 pl-3 pr-1 shadow-soft ring-1 ring-black/5 lg:flex">
          <Link to="/contact" className="inline-flex items-center gap-1 text-sm font-medium text-ink">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            Berhampore
          </Link>
          <LanguageToggle compact className="border-0 bg-transparent" />
        </div>

        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-white p-1 shadow-soft ring-1 ring-black/5 lg:hidden">
          <LanguageToggle compact className="border-0 bg-transparent" />
          <button
            className="tap-target flex h-10 w-10 items-center justify-center rounded-full text-ink"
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
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="pointer-events-auto mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-[28px] bg-white p-3 shadow-soft ring-1 ring-black/5 lg:hidden"
          >
            <div className="flex flex-col">
              {PILLS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-full px-4 py-3 text-sm font-medium',
                      isActive ? 'bg-ink text-white' : 'text-ink hover:bg-black/5',
                    )
                  }
                >
                  {t(link.key)}
                </NavLink>
              ))}
              <NavLink
                to="/accessories"
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-4 py-3 text-sm font-medium',
                    isActive ? 'bg-ink text-white' : 'text-ink hover:bg-black/5',
                  )
                }
              >
                {t('nav.accessories')}
              </NavLink>
            </div>
            <Button
              variant="dealerPrimary"
              href={telUrl(undefined, site)}
              target="_self"
              icon={Phone}
              className="mt-3 w-full"
              onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'mobile-menu' })}
            >
              {t('cta.callUs')}
            </Button>
            <p className="mt-3 text-center text-xs text-muted">
              {site.address.line}, {site.address.pincode}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
