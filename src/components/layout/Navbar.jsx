import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, X, Phone } from 'lucide-react';
import Button from '@/components/ui/Button';
import { NAV_LINKS, SITE, telUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { trackEvent, EVENT } from '@/lib/tracking';
import { cn } from '@/lib/utils';

const NAV_I18N = {
  PRODUCT: 'nav.product',
  Scooters: 'nav.scooters',
  Accessories: 'nav.accessories',
  Compare: 'nav.compare',
  'ABOUT US': 'nav.about',
  SERVICE: 'nav.service',
  FINANCE: 'nav.finance',
  'CONTACT US': 'nav.contact',
};

function navLabel(link, t) {
  return t(NAV_I18N[link.label] || link.label);
}

function DesktopNavItem({ link, t }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const hasChildren = link.children?.length > 0;
  const childActive = hasChildren && link.children.some((c) => location.pathname.startsWith(c.to));
  const isActive = location.pathname === link.to || childActive;
  const label = navLabel(link, t);

  if (!hasChildren) {
    return (
      <NavLink
        to={link.to}
        className={cn(
          'relative whitespace-nowrap px-3 py-2 text-[13px] font-semibold transition-colors xl:px-3.5 xl:text-sm',
          isActive ? 'text-white' : 'text-white/70 hover:text-white',
          isActive &&
            'after:absolute after:bottom-0 after:left-3 after:right-3 after:h-px after:bg-gold',
        )}
      >
        {label}
      </NavLink>
    );
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Link
        to={link.to}
        className={cn(
          'relative inline-flex items-center gap-1 whitespace-nowrap px-3 py-2 text-[13px] font-semibold transition-colors xl:px-3.5 xl:text-sm',
          isActive ? 'text-white' : 'text-white/70 hover:text-white',
          isActive &&
            'after:absolute after:bottom-0 after:left-3 after:right-3 after:h-px after:bg-gold',
        )}
        aria-expanded={open}
        aria-haspopup="true"
        onFocus={() => setOpen(true)}
      >
        {label}
        <ChevronDown className={cn('h-3.5 w-3.5 transition', open && 'rotate-180')} />
      </Link>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-full z-50 min-w-[180px] border border-white/10 bg-ink py-2"
          >
            {link.children.map((child) => (
              <Link
                key={child.to}
                to={child.to}
                className="block px-4 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                {navLabel(child, t)}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navbar() {
  const { site } = useSite();
  const { t } = useLocale();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [mobileProductOpen, setMobileProductOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMobileProductOpen(false);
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
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 w-full border-b border-white/10 bg-ink',
        'pt-[env(safe-area-inset-top,0px)]',
        scrolled && 'shadow-soft',
      )}
    >
      <nav className="container-px flex h-[var(--header-height)] min-w-0 items-center justify-between gap-2">
        <Link
          to="/"
          className="min-w-0 max-w-[calc(100%-3rem)] shrink font-display text-sm font-medium tracking-tight text-white sm:text-base"
          aria-label={SITE.name}
        >
          Biswajit <span className="text-gold">Power Hub</span>
        </Link>

        <div className="hidden min-w-0 shrink items-center gap-0.5 lg:flex">
          {NAV_LINKS.map((link) => (
            <DesktopNavItem key={link.label} link={link} t={t} />
          ))}
        </div>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <LanguageToggle compact tone="dark" />
          <Button
            variant="dealerPrimary"
            size="sm"
            href={telUrl(undefined, site)}
            target="_self"
            icon={Phone}
            onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'navbar' })}
          >
            {t('cta.call')}
          </Button>
        </div>
        <div className="flex shrink-0 items-center gap-1 lg:hidden">
          <LanguageToggle compact tone="dark" />
          <button
            className="tap-target -mr-2 flex items-center justify-center rounded-lg p-2 text-white"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 top-[var(--header-offset)] z-40 bg-black/40 lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-0 top-[var(--header-height)] z-50 max-h-[calc(100dvh-var(--header-offset))] overflow-y-auto border-b border-white/10 bg-ink px-4 pb-6 pt-3 sm:px-5 lg:hidden"
            >
              <div className="flex flex-col gap-0.5">
                {NAV_LINKS.map((link) =>
                  link.children?.length ? (
                    <div key={link.label}>
                      <button
                        type="button"
                        onClick={() => setMobileProductOpen((v) => !v)}
                        className="flex w-full items-center justify-between rounded-lg px-4 py-3.5 text-left text-sm font-medium text-white"
                      >
                        {navLabel(link, t)}
                        <ChevronDown
                          className={cn('h-4 w-4 transition', mobileProductOpen && 'rotate-180')}
                        />
                      </button>
                      {mobileProductOpen && (
                        <div className="mb-1 ml-3 border-l border-line pl-2">
                          {link.children.map((child) => (
                            <NavLink
                              key={child.to}
                              to={child.to}
                              className={({ isActive }) =>
                                cn(
                                  'block rounded-dealer px-4 py-2.5 text-sm font-semibold',
                                  isActive ? 'bg-white/10 text-gold' : 'text-white/75 hover:bg-white/10',
                                )
                              }
                            >
                              {navLabel(child, t)}
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      className={({ isActive }) =>
                        cn(
                          'rounded-lg px-4 py-3.5 text-sm font-semibold transition-colors',
                          isActive ? 'bg-white/10 text-gold' : 'text-white/80 hover:bg-white/10',
                        )
                      }
                    >
                      {navLabel(link, t)}
                    </NavLink>
                  ),
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <LanguageToggle tone="dark" />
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
              <p className="mt-4 text-center text-xs text-white/50">
                {site.address.line}, {site.address.pincode}
              </p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
