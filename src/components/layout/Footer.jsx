import { Link } from 'react-router-dom';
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
  'inline-flex min-h-8 max-w-full items-center py-1 text-xs leading-snug text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0e11] sm:text-[13px]';

function FooterLinkColumn({ title, links, extra, t }) {
  return (
    <section className="min-w-0">
      <h2 className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#c8ec82] sm:text-xs sm:tracking-[0.16em]">
        {title}
      </h2>
      <ul className="mt-2 space-y-0.5 sm:mt-3">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className={linkClass}>
              {FOOTER_PATH_KEYS[link.to] ? t(FOOTER_PATH_KEYS[link.to]) : link.label}
            </Link>
          </li>
        ))}
        {extra}
      </ul>
    </section>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  const { site } = useSite();
  const { t } = useLocale();
  const primaryPhone = site.phones[0];
  const addressLine = formatShowroomAddress(site.address);

  return (
    <footer className="relative mt-auto overflow-x-hidden border-t border-white/10 bg-[#0c0e11] pb-[env(safe-area-inset-bottom)] text-white lg:pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <div className="container-px py-5 sm:py-7">
        <motion.div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-4 xl:grid-cols-7" {...riseProps()}>
          <div className="col-span-2 min-w-0 border-b border-white/10 pb-4 sm:col-span-1 sm:border-0 sm:pb-0">
            <p className="font-display text-base font-semibold leading-tight tracking-tight sm:text-lg">Biswajit <span className="text-[#c8ec82]">Power Hub</span></p>
            <address className="mt-2 max-w-xs break-words not-italic text-xs leading-relaxed text-white/60">
              {addressLine}
            </address>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <a
                href={telUrl(primaryPhone, site)}
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'footer' })}
                className="min-h-8 py-1 font-semibold text-white hover:text-[#c8ec82] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82]"
              >
                {formatPhoneDisplay(primaryPhone)}
              </a>
              <a
                href={whatsappUrl(undefined, site)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'footer' })}
                className="min-h-8 py-1 font-semibold text-white hover:text-[#c8ec82] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82]"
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
              { label: 'Wholesale', to: '/wholesale' },
            ]}
          />
          <FooterLinkColumn
            title={t('footer.own')}
            t={t}
            links={[
              { label: 'Service', to: '/service' },
              { label: 'Warranty & Service Help', to: '/warranty-service-help' },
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
          <FooterLinkColumn
            title={t('footer.support')}
            t={t}
            links={FOOTER_QUICK_LINKS}
            extra={(
              <li>
                <Link to="/contact#callback" className={`${linkClass} font-semibold text-white`}>
                  {t('footer.requestCallback')}
                </Link>
              </li>
            )}
          />
          <FooterLinkColumn
            title={t('footer.legal') || 'Legal & Gallery'}
            t={t}
            links={[
              { label: 'Gallery', to: '/gallery' },
              { label: 'Sales Terms & Warranty', to: '/sales-terms' },
              { label: 'Terms & Conditions', to: '/terms' },
              { label: 'Privacy Policy', to: '/privacy' },
            ]}
          />
        </motion.div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-px flex flex-col items-center gap-1 py-2.5 text-center sm:flex-row sm:justify-between sm:gap-2 sm:py-3 sm:text-left">
          <div>
            <p className="text-[11px] leading-snug text-white/50 sm:text-sm">
              © {year} {site.name}. {t('footer.copy')}
            </p>
            <p className="mt-1 max-w-xl text-[11px] leading-snug text-white/60">{t('footer.rangeNote')}</p>
          </div>
          <p className="text-[11px] text-white/60 sm:text-right sm:text-xs">Berhampore · Murshidabad</p>
        </div>
      </div>
      <p className="container-px pb-3 text-center text-xs font-medium text-white/75">Biswajit Enterprises</p>
    </footer>
  );
}
