import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { SiteImage } from '@/components/common/SiteImage';
import { SITE } from '@/config/site';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { EVENT, trackEvent } from '@/lib/tracking';
import { cn } from '@/lib/utils';

/** Same owner-uploaded wayfinding photo and Maps link on both visit pages. */
export function ShowroomDirections({ from, showExistingPhoto = false, className }) {
  const { t, locale } = useLocale();
  const bn = locale === 'bn';
  const heading = bn ? 'আমাদের শোরুমের ঠিকানা' : 'How to find us';
  const { site } = useSite();
  const { photos } = useSitePhotos();
  const { hash } = useLocation();
  const panel = useRef(null);
  const entrance = photos?.entrance?.url ? photos.entrance : null;
  const fallback = showExistingPhoto
    ? [photos?.gallery?.[0], photos?.hero, photos?.about].find((item) => item?.url)
    : null;
  const photo = entrance || fallback;

  useEffect(() => {
    if (hash !== '#how-to-find-us') return;
    const section = panel.current;
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [hash]);

  return (
    <section
      id="how-to-find-us"
      ref={panel}
      tabIndex={-1}
      aria-labelledby="showroom-directions-heading"
      className={cn('scroll-mt-[calc(var(--header-offset)+1rem)] rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:p-5', className)}
    >
      <h2 id="showroom-directions-heading" className="!m-0 font-display text-xl font-semibold tracking-tight text-heading sm:text-2xl">
        {heading}
      </h2>
      <p className="!mb-0 !mt-1 text-sm leading-relaxed text-body">{t('contact.landmark')}</p>
      {photo ? (
        <figure className="!mb-0 !mt-3">
          <SiteImage
            key={photo.url}
            src={photo.url}
            alt={photo.alt || site.name}
            width={1200}
            height={800}
            srcSetWidths={[480, 800, 1200]}
            sizes="(min-width: 1024px) 45vw, 100vw"
            naturalFrame
            className="w-full rounded-xl bg-sky-100/70"
            placeholderLabel={heading}
          />
          {entrance && <figcaption className="mt-1.5 text-xs text-muted">{bn ? 'শোরুমের প্রবেশপথে বিশ্বজিৎ পাওয়ার হাবের সাইনবোর্ডটি দেখুন।' : 'Look for the Biswajit Power Hub sign at the showroom entrance.'}</figcaption>}
        </figure>
      ) : null}
      <a
        href={site.maps?.link || SITE.maps.link}
        target="_blank"
        rel="noopener noreferrer"
        className="public-primary mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold !no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: `${from}-how-to-find-us` })}
      >
        <MapPin className="size-4 shrink-0" aria-hidden="true" />
        {t('social.mapsCta')}
      </a>
    </section>
  );
}
