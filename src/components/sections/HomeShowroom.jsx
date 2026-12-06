import { motion } from 'framer-motion';
import { MapPin, Phone, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { riseProps } from '@/lib/motion';
import { SiteImage } from '@/components/common/SiteImage';
import Button from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { telUrl, whatsappUrl, formatPhoneDisplay } from '@/config/site';
import { getPriorityLocations } from '@/data/locations';
import { trackEvent, EVENT } from '@/lib/tracking';

/**
 * Admin showroom photos + visit CTAs. Gallery slots come from Site Photos.
 */
export function HomeShowroom() {
  const { t } = useLocale();
  const { site } = useSite();
  const { photos } = useSitePhotos();
  const towns = getPriorityLocations().slice(0, 6);

  const shots = [
    photos?.hero,
    ...(photos?.gallery || []),
    photos?.about,
  ]
    .filter((shot) => shot?.url)
    .filter((shot, index, list) => list.findIndex((item) => item.url === shot.url) === index)
    .slice(0, 4);

  return (
    <section className="bg-[#F6F7F4] py-14 sm:py-20" aria-labelledby="showroom-heading">
      <div className="container-px">
        <motion.p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3F6B12]" {...riseProps()}>
          {t('home.showroomKicker')}
        </motion.p>
        <motion.h2 id="showroom-heading" className="dealer-section-title mt-3 max-w-xl" {...riseProps(0.04)}>
          {t('home.showroomTitle')}
        </motion.h2>
        <motion.p className="mt-3 max-w-2xl text-sm text-body" {...riseProps(0.06)}>
          {t('home.showroomSub', { place: site.address?.line || 'Chunakhali Bus Stand' })}
        </motion.p>

        {shots.length ? (
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {shots.map((shot, index) => (
              <motion.li
                key={shot.url}
                className={`overflow-hidden rounded-[22px] bg-white ${index === 0 ? 'sm:col-span-2 sm:row-span-2' : ''}`}
                {...riseProps(0.05 * index)}
              >
                <SiteImage
                  src={shot.url}
                  alt={shot.alt || `${site.name} showroom`}
                  width={index === 0 ? 960 : 640}
                  height={index === 0 ? 720 : 480}
                  loading="lazy"
                  optimize
                  className={index === 0 ? 'aspect-[4/3] h-full w-full sm:aspect-auto sm:min-h-full' : 'aspect-[4/3] w-full'}
                  imgClassName="h-full w-full object-cover"
                />
              </motion.li>
            ))}
          </ul>
        ) : null}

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
