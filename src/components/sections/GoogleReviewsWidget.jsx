import { HomeSketchLine } from './HomeSketch';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Star } from 'lucide-react';
import { SITE } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { buildGoogleReviewsWidgetDocument, GOOGLE_REVIEWS_ATTRIBUTION, SELECTED_GOOGLE_REVIEWS } from '@/lib/googleReviewSeed';

function ExternalAction({ href, children, onClick, primary = false }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-center text-xs font-semibold leading-snug transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${primary ? 'public-primary' : 'border border-sky-200 bg-white text-heading hover:bg-sky-50'}`}
    >
      <span>{children}</span><ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
    </a>
  );
}

/** Home-only, near-viewport review widget in an opaque-origin sandbox. */
export function GoogleReviewsWidget() {
  const sectionRef = useRef(null);
  const iframeRef = useRef(null);
  const { site } = useSite();
  const { locale } = useLocale();
  const bn = locale === 'bn';
  const [loadWidget, setLoadWidget] = useState(false);
  const [widgetState, setWidgetState] = useState('loading');
  const [widgetHeight, setWidgetHeight] = useState(0);
  const [page, setPage] = useState(0);
  const reviewLink = site?.maps?.reviewLink || SITE.maps.reviewLink;
  const listingLink = site?.maps?.link || SITE.maps.link;
  const pageCount = Math.ceil(SELECTED_GOOGLE_REVIEWS.length / 3);
  const visibleReviews = useMemo(() => SELECTED_GOOGLE_REVIEWS.slice(page * 3, page * 3 + 3), [page]);
  const iframeSrcDoc = useMemo(() => buildGoogleReviewsWidgetDocument(), []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setLoadWidget(true); return undefined; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setLoadWidget(true); observer.disconnect(); }
    }, { rootMargin: '240px 0px' });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.source !== iframeRef.current?.contentWindow || event.data?.source !== 'bph-reviews-widget') return;
      const { type, height } = event.data;
      if (type === 'ready' && Number.isInteger(height) && height >= 64 && height <= 4000) {
        setWidgetHeight(height);
        setWidgetState('ready');
      } else if (['error', 'timeout', 'unfit'].includes(type)) {
        setWidgetState('failed');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!loadWidget) return undefined;
    setWidgetState('loading');
    const timer = window.setTimeout(() => setWidgetState((state) => state === 'loading' ? 'failed' : state), 11000);
    return () => window.clearTimeout(timer);
  }, [loadWidget, iframeSrcDoc]);

  const movePage = (delta) => {
    sectionRef.current?.querySelector('.home-reviews-cards')?.scrollTo({ left: 0 });
    setPage((current) => (current + delta + pageCount) % pageCount);
  };
  const formatDate = (date) => new Intl.DateTimeFormat(bn ? 'bn-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

  return (
    <section ref={sectionRef} className="home-google-reviews" aria-label={bn ? 'Google পর্যালোচনা' : 'Google reviews'}>
      <div className="container-px mx-auto max-w-6xl">
        <h2 className="text-center font-display text-xl font-semibold tracking-tight text-heading sm:text-2xl">
          {bn ? 'Google রিভিউ' : 'Google reviews'}
        </h2>
        <HomeSketchLine className="home-sketch-line-centered home-reviews-sketch" />
        {loadWidget && widgetState !== 'failed' ? (
          <iframe
            key={iframeSrcDoc}
            ref={iframeRef}
            title={bn ? 'নির্বাচিত Google পর্যালোচনা' : 'Selected Google reviews'}
            sandbox="allow-scripts allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            srcDoc={iframeSrcDoc}
            className={`block w-full border-0 bg-transparent ${widgetState === 'ready' ? '' : 'pointer-events-none opacity-0'}`}
            style={{ height: widgetHeight || 1 }}
            tabIndex={widgetState === 'ready' ? 0 : -1}
            aria-hidden={widgetState !== 'ready' || undefined}
            loading="lazy"
          />
        ) : null}

        {(!loadWidget || widgetState !== 'ready') && (
          <div aria-live={widgetState === 'failed' ? 'polite' : undefined}>

            <div className="home-reviews-cards" role="region" tabIndex={0} aria-label={bn ? 'নির্বাচিত Google পর্যালোচনা' : 'Selected Google reviews'}>
              {visibleReviews.map((review) => (
                <article key={review.name} className="home-review-card flex flex-col">
                  <div className="mb-1.5 flex gap-0.5 text-amber-700" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-3 fill-current" />)}
                  </div>
                  <p className="line-clamp-4 break-words text-xs leading-relaxed text-heading">“{review.text}”</p>
                  <p className="mt-auto break-words pt-2 text-xs font-semibold text-body">{review.name}</p>
                  <p className="mt-1 text-xs text-muted">{bn ? 'Google · ৫/৫ · ' : 'Google · 5/5 · '}<time dateTime={review.date}>{formatDate(review.date)}</time></p>
                </article>
              ))}
            </div>
            {pageCount > 1 && (
              <div className="mt-2 flex items-center justify-center gap-2">
                <button type="button" className="home-reviews-page-control" onClick={() => movePage(-1)} aria-label={bn ? 'আগের নির্বাচিত পর্যালোচনা' : 'Previous selected reviews'}><ChevronLeft aria-hidden="true" /></button>
                <span className="text-xs text-body" aria-live="polite">{page + 1} / {pageCount}</span>
                <button type="button" className="home-reviews-page-control" onClick={() => movePage(1)} aria-label={bn ? 'পরের নির্বাচিত পর্যালোচনা' : 'Next selected reviews'}><ChevronRight aria-hidden="true" /></button>
              </div>
            )}
          </div>
        )}

        <div className="home-review-actions mt-3 justify-center">
          <ExternalAction href={reviewLink} primary>
            {bn ? 'Google-এ রিভিউ লিখুন' : 'Leave a Review on Google'}
          </ExternalAction>
          <ExternalAction href={listingLink}>
            {bn ? 'Google Maps-এ বর্তমান রিভিউ পড়ুন' : 'Read current reviews on Google Maps'}
          </ExternalAction>
        </div>
        <p className="mt-1.5 text-center text-xs text-muted">
          <a className="underline underline-offset-4 focus-visible:outline focus-visible:outline-2" href={GOOGLE_REVIEWS_ATTRIBUTION} target="_blank" rel="noopener noreferrer">
            {bn ? 'ReplyOnTheFly-এর রিভিউ' : 'Reviews by ReplyOnTheFly'}
          </a>
        </p>
      </div>
    </section>
  );
}
