import { motion } from 'framer-motion';
import { Images, MapPin, Phone, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { riseProps } from '@/lib/motion';
import Button from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { telUrl, whatsappUrl, formatPhoneDisplay } from '@/config/site';
import { getPriorityLocations } from '@/data/locations';
import { trackEvent, EVENT } from '@/lib/tracking';
import { HomeSketchLine, HomeSketchPointer } from './HomeSketch';

/**
 * Admin showroom photos + visit CTAs. Gallery slots come from Site Photos.
 */
export function HomeShowroom() {
  const { t } = useLocale();
  const { site } = useSite();
  const towns = getPriorityLocations().slice(0, 6);

  return (
    <section className="bg-[#F6F7F4] py-14 sm:py-20" aria-labelledby="showroom-heading">
      <div className="container-px">
        <motion.p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3F6B12]" {...riseProps()}>
          {t('home.showroomKicker')}
        </motion.p>
        <motion.h2 id="showroom-heading" className="dealer-section-title mt-3 max-w-xl" {...riseProps(0.04)}>
          {t('home.showroomTitle')}
        </motion.h2>
        <HomeSketchLine />
        <motion.p className="mt-3 max-w-2xl text-sm text-body" {...riseProps(0.06)}>
          {t('home.showroomSub', { place: site.address?.line || 'Chunakhali Bus Stand' })}
        </motion.p>

        <div className="home-sketch-gallery-action">
          <Link
            to="/gallery"
            className="inline-flex min-w-0 min-h-11 items-center gap-2 rounded-full border border-[#d9dfd0] bg-white px-5 text-sm font-semibold text-[#273323] transition hover:border-[#89a96d] hover:bg-[#f4f7f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527a3a] focus-visible:ring-offset-2"
          >
            <Images className="h-4 w-4 shrink-0" aria-hidden />
            {t('gallery.view')}
          </Link>
          <HomeSketchPointer />
        </div>

        <div className="mt-8 grid gap-5 rounded-[24px] bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F3F4F1] text-ink">
                <MapPin className="h-5 w-5" aria-hidden />
              </span>
              <p className="text-sm leading-relaxed text-body">{site.address.full}</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F3F4F1] text-ink">
                <Phone className="h-5 w-5" aria-hidden />
              </span>
              <a
                href={telUrl(undefined, site)}
                className="text-sm font-semibold text-ink hover:underline"
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'home-showroom' })}
              >
                {formatPhoneDisplay(site.phones[0])}
              </a>
            </div>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F3F4F1] text-ink">
                <MessageCircle className="h-5 w-5" aria-hidden />
              </span>
              <a
                href={whatsappUrl(undefined, site)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-ink hover:underline"
                onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'home-showroom' })}
              >
                {t('home.whatsappUs')}
              </a>
            </div>
          </div>
          <Button
            href={site.maps?.link}
            variant="dealerPrimary"
            className="shrink-0 self-start sm:self-center"
            onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: 'home-showroom' })}
          >
            {t('home.getDirection')}
          </Button>
        </div>

        <div className="mt-6">
          <p className="text-sm font-semibold text-ink">{t('home.serving')}</p>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {towns.map((town) => (
              <li key={town.slug}>
                <Link to={town.path} className="text-body underline-offset-2 hover:text-ink hover:underline">
                  {town.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/areas-we-serve" className="font-semibold text-ink underline-offset-2 hover:underline">
                {t('home.allAreas')}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
