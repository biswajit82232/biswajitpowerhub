import { useEffect, useState } from 'react';
import { EV_MISSION_PATH, evMissionLinks } from '@/data/evMissionLinks';
import { EXCHANGE_PATH, exchangeCopy } from '@/data/exchangePage';
import { CUSTOMER_HANDOVER_PAGE } from '@/data/customerHandoverPage';
import { PRICE_COMPARISON } from '@/data/priceComparison';
import { Link } from 'react-router-dom';
import { Facebook, Instagram } from 'lucide-react';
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
import { showroomPhones } from '@/lib/showroomPhones';

const linkClass =
  'flex min-h-7 w-full items-center break-words [overflow-wrap:anywhere] py-0.5 text-xs leading-snug text-white/70 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0e11] sm:text-[13px]';

function FooterLinkColumn({ title, links, extra, t }) {
  return (
    <section className="min-w-0 border-t border-white/10 pt-2">
      <h2 className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#c8ec82] sm:text-xs sm:tracking-[0.16em]">
        {title}
      </h2>
      <ul className="mt-1">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className={linkClass}>
              <span className="min-w-0">{FOOTER_PATH_KEYS[link.to] ? t(FOOTER_PATH_KEYS[link.to]) : link.label}</span>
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
  const { site, loading, settingsVerified } = useSite();
  const { t, locale } = useLocale();
  const [directoryPhones, setDirectoryPhones] = useState(null);
  useEffect(() => {
    if (loading || settingsVerified) return undefined;
    const controller = new AbortController();
    fetch('/api/showroom-contact', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        const verified = showroomPhones(data?.phones);
        if (!controller.signal.aborted && verified.length) setDirectoryPhones(verified);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [loading, settingsVerified]);
  const phones = settingsVerified || !directoryPhones ? showroomPhones(site.phones) : directoryPhones;
  const addressLine = formatShowroomAddress(site.address);

  return (
    <footer id="site-footer" className="relative mt-auto overflow-x-hidden border-t border-white/10 bg-[#0c0e11] pb-[env(safe-area-inset-bottom)] text-white">
      <div className="container-px py-3.5 sm:py-5">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-6">
          <div className="col-span-full flex min-w-0 flex-wrap items-start justify-between gap-x-6 gap-y-1.5 pb-1">
            <div className="min-w-0">
              <p className="font-display text-base font-semibold leading-tight tracking-tight sm:text-lg">Biswajit <span className="text-[#c8ec82]">Power Hub</span></p>
              <address className="mt-1 break-words not-italic text-xs leading-snug text-white/60">
                {addressLine}
              </address>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 text-xs">
              <ul aria-label={locale === 'bn' ? 'শোরুমের ফোন নম্বর' : 'Showroom phone numbers'} className="flex w-full min-w-0 flex-wrap gap-x-4 sm:w-auto">
                {phones.map((phone) => (
                  <li key={phone}>
                    <a
                      data-showroom-phone
                      href={telUrl(phone, site)}
                      onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'footer' })}
                      className="inline-flex min-h-11 items-center whitespace-nowrap font-semibold text-white hover:text-[#c8ec82] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82]"
                    >
                      <bdi>{formatPhoneDisplay(phone)}</bdi>
                    </a>
                  </li>
                ))}
              </ul>
              <a
                href={whatsappUrl(undefined, site)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'footer' })}
                className="inline-flex min-h-9 items-center font-semibold text-white hover:text-[#c8ec82] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82]"
              >
                {t('cta.whatsapp')}
              </a>
              {site.social?.instagram ? (
                <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="inline-flex size-7 items-center justify-center rounded-sm text-white/65 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c8ec82]">
                  <Instagram className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
              {site.social?.facebook ? (
                <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="inline-flex size-7 items-center justify-center rounded-sm text-white/65 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c8ec82]">
                  <Facebook className="h-4 w-4" aria-hidden="true" />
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
                  <span className="min-w-0">{t('footer.viewAll')}</span>
                </Link>
              </li>
            )}
          />
          <FooterLinkColumn
            title={t('footer.buy')}
            t={t}
            links={[
              { label: 'Finance', to: '/finance' },
              { label: 'Finance & EMI terms', to: '/finance-terms' },
              { label: 'Compare', to: '/compare' },
              { label: 'Test ride', to: '/test-ride-berhampore' },
              { label: 'Offers', to: '/offers' },
              { label: exchangeCopy(locale).label, to: EXCHANGE_PATH },
              { label: evMissionLinks(locale).link, to: EV_MISSION_PATH },
              { label: PRICE_COMPARISON.linkLabel, to: PRICE_COMPARISON.path },
              { label: 'Wholesale', to: '/wholesale' },
            ]}
          />
          <FooterLinkColumn
            title={t('footer.own')}
            t={t}
            links={[
              { label: 'Service', to: '/service' },
              { label: 'Battery warranty check', to: '/service/battery' },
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
              { label: locale === 'bn' ? 'আমাদের শোরুমের ঠিকানা' : 'How to find us', to: '/contact#how-to-find-us' },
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
                  <span className="min-w-0">{t('footer.requestCallback')}</span>
                </Link>
              </li>
            )}
          />
          <FooterLinkColumn
            title={t('footer.legal') || 'Legal & Gallery'}
            t={t}
            links={[
              { label: 'Gallery', to: '/gallery' },
              { label: t('handover.link'), to: CUSTOMER_HANDOVER_PAGE.path },
              { label: 'Sales Terms & Warranty', to: '/sales-terms' },
              { label: 'Terms & Conditions', to: '/terms' },
              { label: 'Privacy Policy', to: '/privacy' },
            ]}
          />
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-px flex flex-col items-center gap-1.5 py-2 text-center sm:flex-row sm:justify-between sm:gap-4 sm:text-left">
          <div>
            <p className="text-xs leading-snug text-white/60">
              © {year} {site.name}. {t('footer.copy')}
            </p>
            <p className="mt-1 max-w-xl text-[11px] leading-snug text-white/60">{t('footer.rangeNote')}</p>
          </div>
          <div className="flex flex-wrap items-baseline justify-center gap-x-2 text-xs leading-snug sm:justify-end sm:text-right">
            <p className="text-white/60">Berhampore · Murshidabad</p>
            <p className="font-medium text-white/75">Biswajit Enterprises</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
