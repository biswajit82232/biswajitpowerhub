import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { SITE } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { buildGoogleReviewsWidgetDocument, SELECTED_GOOGLE_REVIEWS } from '@/lib/googleReviewSeed';

function ExternalAction({ href, children, onClick, primary = false }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-4 py-3 text-center text-sm font-semibold leading-snug transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${primary ? 'public-primary' : 'border border-sky-200 bg-white text-heading hover:bg-sky-50'}`}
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
      setWidgetState(event.data.type === 'ready' ? 'ready' : 'failed');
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

  const movePage = (delta) => setPage((current) => (current + delta + pageCount) % pageCount);
  const formatDate = (date) => new Intl.DateTimeFormat(bn ? 'bn-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

  return (
    <section ref={sectionRef} className="home-google-reviews" aria-label={bn ? 'Google পর্যালোচনা' : 'Google reviews'}>
      <div className="container-px">
        {loadWidget && widgetState !== 'failed' ? (
          <iframe
            key={iframeSrcDoc}
            ref={iframeRef}
            title={bn ? 'নির্বাচিত Google পর্যালোচনা' : 'Selected Google reviews'}
            sandbox="allow-scripts allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            srcDoc={iframeSrcDoc}
            className={`home-reviews-live w-full ${widgetState === 'ready' ? 'is-ready' : 'is-loading'}`}
            loading="lazy"
          />
        ) : null}

        {(!loadWidget || widgetState !== 'ready') && (
          <div aria-live={widgetState === 'failed' ? 'polite' : undefined}>
            {widgetState === 'failed' && <p className="mb-3 text-sm text-body">{bn ? 'লাইভ রিভিউ লোড হয়নি। নির্বাচিত মতামত নিচে দেখুন।' : 'Live reviews did not load. The selected reviews are shown below.'}</p>}
            <div className="home-reviews-cards" aria-label={bn ? 'নির্বাচিত Google পর্যালোচনা' : 'Selected Google reviews'}>
              {visibleReviews.map((review) => (
                <article key={review.name} className="home-review-card">
                  <p className="text-sm leading-relaxed text-heading">“{review.text}”</p>
                  <p className="mt-4 text-xs font-semibold text-body">{review.name}</p>
                  <p className="mt-1 text-xs text-muted">{bn ? 'Google-এ নির্বাচিত পর্যালোচনা · ৫/৫ · ' : 'Selected Google review · 5/5 · '}<time dateTime={review.date}>{formatDate(review.date)}</time></p>
                </article>
              ))}
            </div>
            {pageCount > 1 && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <button type="button" className="home-reviews-page-control" onClick={() => movePage(-1)} aria-label={bn ? 'আগের নির্বাচিত পর্যালোচনা' : 'Previous selected reviews'}><ChevronLeft aria-hidden="true" /></button>
                <span className="text-xs text-body" aria-live="polite">{page + 1} / {pageCount}</span>
                <button type="button" className="home-reviews-page-control" onClick={() => movePage(1)} aria-label={bn ? 'পরের নির্বাচিত পর্যালোচনা' : 'Next selected reviews'}><ChevronRight aria-hidden="true" /></button>
              </div>
            )}
          </div>
        )}

        <div className="home-review-actions mt-4">
          <ExternalAction href={reviewLink} primary>
            {bn ? 'Google-এ রিভিউ লিখুন' : 'Leave a Review on Google'}
          </ExternalAction>
          <ExternalAction href={listingLink}>
            {bn ? 'Google Maps-এ বর্তমান রিভিউ পড়ুন' : 'Read current reviews on Google Maps'}
          </ExternalAction>
        </div>
      </div>
    </section>
  );
}
