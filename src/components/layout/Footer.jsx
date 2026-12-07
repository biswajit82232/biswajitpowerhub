import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Facebook, Instagram } from 'lucide-react';
import { riseProps } from '@/lib/motion';
import { Logo } from '@/components/common/Logo';
import {
  FOOTER_QUICK_LINKS,
  FOOTER_MODEL_LINKS,
  whatsappUrl,
  telUrl,
  formatPhoneDisplay,
  formatShowroomAddress,
} from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { useLocale } from '@/context/LocaleContext';
import { FOOTER_PATH_KEYS } from '@/i18n/messages';

const linkClass =
  'inline-flex min-h-8 items-center py-0.5 text-[13px] leading-snug text-white/70 transition hover:text-white sm:min-h-9 sm:text-sm';

function FooterLinkColumn({ title, links, extra, t }) {
  const detailsRef = useRef(null);
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const sync = () => setDesktop(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (detailsRef.current) detailsRef.current.open = desktop;
  }, [desktop]);

  return (
    <details ref={detailsRef} className="footer-link-group">
      <summary className="text-sm font-medium text-go">
        {title}
      </summary>
      <ul className="mt-2 space-y-0.5 sm:mt-3 sm:space-y-1">
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className={linkClass}>
              {FOOTER_PATH_KEYS[l.to] ? t(FOOTER_PATH_KEYS[l.to]) : l.label}
            </Link>
          </li>
        ))}
        {extra}
      </ul>
    </details>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  const { site } = useSite();
  const { t } = useLocale();
  const primaryPhone = site.phones[0];
  const addressLine = formatShowroomAddress(site.address);

  return (
    <footer className="relative mt-auto overflow-x-hidden border-t border-white/10 bg-[#0c0e11] pb-[calc(5rem+env(safe-area-inset-bottom))] text-white">
      <div className="container-px border-b border-white/10 py-7 sm:py-10">
        <p className="font-display text-2xl font-normal tracking-tight sm:text-4xl">
          Biswajit <span className="text-[#B7E06A]">Power Hub</span>
        </p>
        <p className="mt-3 max-w-md text-sm text-white/70">{site.tagline}</p>
      </div>
      <div className="container-px py-5 sm:py-8">
        <div className="mb-5 sm:mb-8 lg:mb-0 lg:hidden">
          <Logo compact light className="origin-left scale-90 sm:scale-100" />
          <address className="mt-2 not-italic text-xs leading-relaxed text-white/60 sm:mt-3 sm:text-sm">
            {addressLine}
          </address>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:mt-3 sm:text-sm">
            <a
              href={telUrl(primaryPhone, site)}
              onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'footer' })}
              className="font-semibold text-white hover:text-go"
            >
              {formatPhoneDisplay(primaryPhone)}
            </a>
            <span className="text-line" aria-hidden>
              |
            </span>
            <a
              href={whatsappUrl(undefined, site)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'footer' })}
              className="font-semibold text-white hover:text-go"
            >
              {t('cta.whatsapp')}
            </a>
          </div>
          <div className="mt-3 flex gap-3">
            {site.social?.instagram ? (
              <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-white/70 hover:text-white">
                <Instagram className="h-5 w-5" />
              </a>
            ) : null}
            {site.social?.facebook ? (
              <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-white/70 hover:text-white">
                <Facebook className="h-5 w-5" />
              </a>
            ) : null}
          </div>
        </div>

        <motion.div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:gap-x-6 sm:gap-y-3 lg:grid-cols-3 xl:grid-cols-6 xl:gap-8" {...riseProps()}>
          <div className="hidden lg:block">
            <Logo compact light className="origin-left" />
            <address className="mt-4 not-italic text-sm leading-relaxed text-white/60">
              {addressLine}
            </address>
            <p className="mt-3">
              <a
                href={telUrl(primaryPhone, site)}
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'footer' })}
                className="text-sm font-semibold text-white hover:text-go"
              >
                {formatPhoneDisplay(primaryPhone)}
              </a>
            </p>
            <p className="mt-1">
              <a
                href={whatsappUrl(undefined, site)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'footer' })}
                className="text-sm font-semibold text-white hover:text-go"
              >
                {t('cta.whatsapp')}
              </a>
            </p>
            <div className="mt-4 flex gap-3">
              {site.social?.instagram ? (
                <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-white/70 hover:text-white">
                  <Instagram className="h-5 w-5" />
                </a>
              ) : null}
              {site.social?.facebook ? (
                <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-white/70 hover:text-white">
                  <Facebook className="h-5 w-5" />
                </a>
              ) : null}
            </div>
          </div>

          <FooterLinkColumn
            title={t('footer.scooters')}
            t={t}
            links={FOOTER_MODEL_LINKS}
            extra={
              <li>
                <Link to="/scooters" className={`${linkClass} font-semibold text-white`}>
                  {t('footer.viewAll')}
                </Link>
              </li>
            }
          />

          <FooterLinkColumn
            title={t('footer.buy')}
            t={t}
            links={[
              { label: 'Finance', to: '/finance' },
              { label: 'Compare', to: '/compare' },
              { label: 'Test ride', to: '/test-ride-berhampore' },
              { label: 'Offers', to: '/offers' },
            ]}
          />

          <FooterLinkColumn
            title={t('footer.own')}
            t={t}
            links={[
              { label: 'Service', to: '/service' },
              { label: 'Battery upgrade', to: '/battery-upgrade-berhampore' },
              { label: 'Battery guide', to: '/guides/battery-upgrade-guide-berhampore' },
              { label: 'Accessories', to: '/accessories' },
              { label: 'Guides', to: '/guides' },
            ]}
          />

          <FooterLinkColumn
            title={t('footer.company')}
            t={t}
            links={[
              { label: 'About', to: '/about' },
              { label: 'Our Community', to: '/community' },
              { label: 'Social', to: '/social' },
            ]}
          />

          <FooterLinkColumn title={t('footer.support')} t={t} links={FOOTER_QUICK_LINKS} />
        </motion.div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-px flex flex-col items-center gap-1 py-3 text-center sm:flex-row sm:justify-between sm:gap-2 sm:py-5 sm:text-left">
          <div>
            <p className="text-[11px] leading-snug text-white/50 sm:text-sm">
              © {year} {site.name}. {t('footer.copy')}
            </p>
            <p className="mt-1 max-w-xl text-[11px] leading-snug text-white/40">{t('footer.rangeNote')}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[11px] sm:gap-x-3 sm:text-sm">
            <Link to="/terms" className="text-white/50 hover:text-white">
              {t('footer.terms')}
            </Link>
            <Link to="/sales-terms" className="text-white/50 hover:text-white">
              {t('salesTerms.footer')}
            </Link>
            <Link to="/gallery" className="text-white/50 hover:text-white">
              {t('footer.gallery')}
            </Link>
            <Link to="/privacy" className="text-white/50 hover:text-white">
              {t('footer.privacyShort')}
            </Link>
            <Link to="/about" className="text-white/50 hover:text-white">
              {t('footer.about')}
            </Link>
            <Link to="/social" className="text-white/50 hover:text-white">
              {t('social.nav')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
