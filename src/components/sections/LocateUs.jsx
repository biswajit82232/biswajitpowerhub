import { motion } from 'framer-motion';
import { MapPin, Phone, MessageCircle } from 'lucide-react';
import { riseProps } from '@/lib/motion';
import { Link } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { telUrl, whatsappUrl, formatPhoneDisplay } from '@/config/site';
import { getPriorityLocations } from '@/data/locations';
import { useSite } from '@/context/SiteSettingsContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { useLocale } from '@/context/LocaleContext';

/**
 * LOCATE US — full-width navy band with address, phone, WhatsApp, GET DIRECTION.
 */
export function LocateUs() {
  const { site } = useSite();
  const { t } = useLocale();
  const towns = getPriorityLocations().slice(0, 6);

  return (
    <section
      className="border-b border-line bg-white py-12 sm:py-14"
      aria-labelledby="locate-heading"
    >
      <div className="container-px">
        <motion.h2 id="locate-heading" className="dealer-section-title" {...riseProps()}>
          {t('home.locate')}
        </motion.h2>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div className="grid flex-1 gap-5 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-navy">
                <MapPin className="h-5 w-5" />
              </span>
              <p className="text-sm leading-relaxed text-body">{site.address.full}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-navy">
                <Phone className="h-5 w-5" />
              </span>
              <a
                href={telUrl(undefined, site)}
                className="text-sm font-semibold text-navy hover:underline"
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'locate-us' })}
              >
                {formatPhoneDisplay(site.phones[0])}
              </a>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-navy">
                <MessageCircle className="h-5 w-5" />
              </span>
              <a
                href={whatsappUrl(undefined, site)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-navy hover:underline"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'locate-us' })}
              >
                {t('home.whatsappUs')}
              </a>
            </div>
          </div>

          <Button
            href={site.maps?.link}
            variant="dealerPrimary"
            className="shrink-0 self-start lg:self-center"
            onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: 'locate-us' })}
          >
            {t('home.getDirection')}
          </Button>
        </div>

        <div className="mt-8 border-t border-line pt-5">
          <p className="text-sm font-semibold text-navy">{t('home.serving')}</p>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {towns.map((town) => (
              <li key={town.slug}>
                <Link to={town.path} className="text-body underline-offset-2 hover:text-navy hover:underline">
                  {town.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/areas-we-serve" className="font-semibold text-navy underline-offset-2 hover:underline">
                {t('home.allAreas')}
              </Link>
            </li>
            <li>
              <Link to="/electric-scooter-near-me-berhampore" className="font-semibold text-navy underline-offset-2 hover:underline">
                {t('home.nearMe')}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
