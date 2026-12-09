import { EV_MISSION_PATH, evMissionLinks } from '@/data/evMissionLinks';
import { EXCHANGE_PATH } from '@/data/exchangePage';
import { CUSTOMER_HANDOVER_PAGE } from '@/data/customerHandoverPage';
import { PRICE_COMPARISON } from '@/data/priceComparison';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import {
  FOOTER_QUICK_LINKS, FOOTER_MODEL_LINKS, whatsappUrl, telUrl, formatPhoneDisplay, formatShowroomAddress,
} from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { useLocale } from '@/context/LocaleContext';
import { FOOTER_PATH_KEYS } from '@/i18n/messages';
import { showroomPhones } from '@/lib/showroomPhones';
import './storefrontFooter.css';

function FooterLinkColumn({ title, id, links, t }) {
  return (
    <section className="storefront-footer-group" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul>
        {links.map(({ label, to }) => (
          <li key={to}>
            <Link to={to} className="storefront-footer-link">
              {FOOTER_PATH_KEYS[to] ? t(FOOTER_PATH_KEYS[to]) : label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  const { site } = useSite();
  const { t, locale } = useLocale();
  const bn = locale === 'bn';
  const phones = showroomPhones(site.phones);
  const addressLine = formatShowroomAddress(site.address);
  const columns = [
    {
      id: 'scooters', title: t('footer.scooters'),
      links: [{ label: t('footer.viewAll'), to: '/scooters' }, ...FOOTER_MODEL_LINKS, { label: 'Compare', to: '/compare' }],
    },
    {
      id: 'buy', title: t('footer.buy'),
      links: [
        { label: 'Test ride', to: '/test-ride-berhampore' },
        { label: 'Offers', to: '/offers' },
        { label: 'Finance', to: '/finance' },
        { label: 'Finance & EMI terms', to: '/finance-terms' },
        { label: bn ? 'পেট্রল গাড়ি এক্সচেঞ্জ' : 'Petrol vehicle exchange', to: EXCHANGE_PATH },
        { label: bn ? 'দাম তুলনা' : 'Price comparison', to: PRICE_COMPARISON.path },
        { label: 'Wholesale', to: '/wholesale' },
      ],
    },
    {
      id: 'service', title: bn ? 'সার্ভিস ও ব্যাটারি' : 'Service & batteries',
      links: [
        { label: 'Service', to: '/service' },
        { label: 'Battery warranty check', to: '/service/battery' },
        { label: 'Warranty & Service Help', to: '/warranty-service-help' },
        { label: 'Battery upgrade', to: '/battery-upgrade-berhampore' },
        { label: 'Battery guide', to: '/guides/battery-upgrade-guide-berhampore' },
        { label: 'Accessories', to: '/accessories' },
        { label: 'Guides', to: '/guides' },
      ],
    },
    {
      id: 'visit', title: bn ? 'শোরুমে আসুন' : 'Visit the showroom',
      links: [
        ...FOOTER_QUICK_LINKS,
        { label: bn ? 'কীভাবে আসবেন' : 'How to find us', to: '/contact#how-to-find-us' },
        { label: t('footer.requestCallback'), to: '/contact#callback' },
      ],
    },
    {
      id: 'company', title: t('footer.company'),
      links: [
        { label: 'About', to: '/about' },
        { label: 'Gallery', to: '/gallery' },
        { label: t('handover.link'), to: CUSTOMER_HANDOVER_PAGE.path },
        { label: 'Our Community', to: '/community' },
        { label: evMissionLinks(locale).link, to: EV_MISSION_PATH },
        { label: 'Social', to: '/social' },
      ],
    },
    {
      id: 'legal', title: bn ? 'নীতিমালা' : 'Policies',
      links: [
        { label: 'Sales Terms & Warranty', to: '/sales-terms' },
        { label: 'Terms & Conditions', to: '/terms' },
        { label: 'Privacy Policy', to: '/privacy' },
      ],
    },
  ];

  return (
    <footer id="site-footer" className="storefront-footer mt-auto pb-[env(safe-area-inset-bottom)]">
      <div className="container-px">
        <div className="storefront-footer-showroom">
          <div className="min-w-0">
            <p className="storefront-footer-brand">Biswajit <span>Power Hub</span></p>
            <address className="storefront-footer-address">
              <MapPin size={15} aria-hidden="true" />
              <span>{addressLine}</span>
            </address>
          </div>
          <div className="storefront-footer-contact">
            {phones.map((phone) => (
              <a key={phone} href={telUrl(phone, site)} onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'footer' })} className="storefront-footer-action">
                <Phone size={15} aria-hidden="true" /><bdi>{formatPhoneDisplay(phone)}</bdi>
              </a>
            ))}
            <a href={whatsappUrl(undefined, site)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'footer' })} className="storefront-footer-action storefront-footer-whatsapp">
              <MessageCircle size={15} aria-hidden="true" />{t('cta.whatsapp')}
            </a>
          </div>
        </div>

        <nav aria-label={bn ? 'ফুটার নেভিগেশন' : 'Footer navigation'} className="storefront-footer-grid">
          {columns.map((column) => <FooterLinkColumn key={column.id} {...column} id={`footer-group-${column.id}`} t={t} />)}
        </nav>

        <div className="storefront-footer-base">
          <div className="min-w-0">
            <p className="storefront-footer-fine">{t('footer.rangeNote')}</p>
            <p className="storefront-footer-copyright">© {year} {site.name}. <span className="storefront-footer-operator">Biswajit Enterprises</span></p>
          </div>
          {(site.social?.instagram || site.social?.facebook) && <div className="storefront-footer-social">
            {site.social?.instagram && <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={17} aria-hidden="true" /></a>}
            {site.social?.facebook && <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook size={17} aria-hidden="true" /></a>}
          </div>}
        </div>
      </div>
    </footer>
  );
}
