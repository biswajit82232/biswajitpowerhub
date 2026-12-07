import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Facebook, Instagram } from 'lucide-react';
import { riseProps } from '@/lib/motion';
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
  'inline-flex min-h-7 items-center py-0.5 text-xs leading-snug text-white/65 transition hover:text-white sm:min-h-8 sm:text-[13px]';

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
      <summary className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c8ec82] sm:text-xs">
        {title}
      </summary>
      <ul className="mt-1.5 space-y-0 sm:mt-2">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className={linkClass}>
              {FOOTER_PATH_KEYS[link.to] ? t(FOOTER_PATH_KEYS[link.to]) : link.label}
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
      <div className="container-px py-5 sm:py-7">
        <motion.div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:gap-x-7 sm:gap-y-6 lg:grid-cols-3 xl:grid-cols-6" {...riseProps()}>
          <div className="col-span-2 border-b border-white/10 pb-3 sm:col-span-1 sm:border-0 sm:pb-0">
            <p className="font-display text-lg font-semibold tracking-tight sm:text-xl">Biswajit <span className="text-[#c8ec82]">Power Hub</span></p>
            <address className="mt-1.5 max-w-xs not-italic text-[11px] leading-relaxed text-white/55 sm:text-xs">
              {addressLine}
            </address>
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <a
                href={telUrl(primaryPhone, site)}
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'footer' })}
                className="font-semibold text-white hover:text-[#c8ec82]"
              >
                {formatPhoneDisplay(primaryPhone)}
              </a>
              <a
                href={whatsappUrl(undefined, site)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'footer' })}
                className="font-semibold text-white hover:text-[#c8ec82]"
              >
                {t('cta.whatsapp')}
              </a>
            </div>
            <div className="mt-2 flex gap-2.5">
              {site.social?.instagram ? (
                <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-white/65 hover:text-white">
                  <Instagram className="h-4 w-4" />
                </a>
              ) : null}
              {site.social?.facebook ? (
                <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-white/65 hover:text-white">
                  <Facebook className="h-4 w-4" />
                </a>
              ) : null}
            </div>
          </div>

          <FooterLinkColumn
            title={t('footer.scooters')}
            t={t}
            links={FOOTER_MODEL_LINKS}
            extra={(
              <li>
                <Link to="/scooters" className={`${linkClass} font-semibold text-white`}>
                  {t('footer.viewAll')}
                </Link>
              </li>
            )}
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
        <div className="container-px flex flex-col items-center gap-1 py-2.5 text-center sm:flex-row sm:justify-between sm:gap-2 sm:py-3 sm:text-left">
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
