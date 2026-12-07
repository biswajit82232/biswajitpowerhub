import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from 'lucide-react';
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
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-4 py-3 text-center text-sm font-semibold leading-snug transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${primary ? 'bg-brand-500 text-ink hover:bg-brand-400' : 'border border-white/20 bg-white/5 text-white hover:bg-white/10'}`}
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
  const [reducedMotion, setReducedMotion] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [page, setPage] = useState(0);
  const reviewLink = site?.maps?.reviewLink || SITE.maps.reviewLink;
  const listingLink = site?.maps?.link || SITE.maps.link;
  const pageCount = Math.ceil(SELECTED_GOOGLE_REVIEWS.length / 3);
  const visibleReviews = useMemo(() => SELECTED_GOOGLE_REVIEWS.slice(page * 3, page * 3 + 3), [page]);
  const iframeSrcDoc = useMemo(() => buildGoogleReviewsWidgetDocument(reducedMotion || !autoplay ? '0' : '4'), [reducedMotion, autoplay]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return undefined;
    const update = () => { setReducedMotion(media.matches); if (media.matches) setAutoplay(false); };
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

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
    <section ref={sectionRef} className="home-google-reviews" aria-labelledby="home-reviews-heading">
      <div className="container-px">
        <div className="home-google-reviews-heading">
          <div>
            <p className="eyebrow">{bn ? 'চুনাখালি শোরুমের অভিজ্ঞতা' : 'From the Chunakhali showroom'}</p>
            <h2 id="home-reviews-heading" className="dealer-section-title mt-2 !text-left">
              {bn ? 'গ্রাহকদের নির্বাচিত মতামত' : 'Selected customer reviews'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">
              {bn ? 'এগুলি নির্বাচিত Google পর্যালোচনা। সর্বশেষ পর্যালোচনা Google Maps-এ দেখুন।' : 'A small selection of Google reviews. Read the current listing on Google Maps.'}
            </p>
          </div>
          {!reducedMotion && (
            <button type="button" className="home-reviews-motion-control" onClick={() => setAutoplay((value) => !value)} aria-pressed={!autoplay}>
              {autoplay ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {autoplay ? (bn ? 'চলমান রিভিউ থামান' : 'Pause moving reviews') : (bn ? 'রিভিউ চালু করুন' : 'Resume moving reviews')}
            </button>
          )}
        </div>

        {loadWidget && widgetState !== 'failed' ? (
          <iframe
            key={iframeSrcDoc}
            ref={iframeRef}
            title={bn ? 'নির্বাচিত Google পর্যালোচনা' : 'Selected Google reviews'}
            sandbox="allow-scripts allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            srcDoc={iframeSrcDoc}
            className={`home-reviews-live mt-6 w-full ${widgetState === 'ready' ? 'is-ready' : 'is-loading'}`}
            loading="lazy"
          />
        ) : null}

        {(!loadWidget || widgetState !== 'ready') && (
          <div className="mt-6" aria-live={widgetState === 'failed' ? 'polite' : undefined}>
            {widgetState === 'failed' && <p className="mb-3 text-sm text-white/75">{bn ? 'লাইভ রিভিউ লোড হয়নি। নির্বাচিত মতামত নিচে দেখুন।' : 'Live reviews did not load. The selected reviews are shown below.'}</p>}
            <div className="home-reviews-cards" aria-label={bn ? 'নির্বাচিত Google পর্যালোচনা' : 'Selected Google reviews'}>
              {visibleReviews.map((review) => (
                <article key={review.name} className="home-review-card">
                  <p className="text-sm leading-relaxed text-white">“{review.text}”</p>
                  <p className="mt-4 text-xs font-semibold text-white/80">{review.name}</p>
                  <p className="mt-1 text-xs text-white/60">{bn ? 'Google-এ নির্বাচিত পর্যালোচনা · ৫/৫ · ' : 'Selected Google review · 5/5 · '}<time dateTime={review.date}>{formatDate(review.date)}</time></p>
                </article>
              ))}
            </div>
            {pageCount > 1 && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <button type="button" className="home-reviews-page-control" onClick={() => movePage(-1)} aria-label={bn ? 'আগের নির্বাচিত পর্যালোচনা' : 'Previous selected reviews'}><ChevronLeft aria-hidden="true" /></button>
                <span className="text-xs text-white/70" aria-live="polite">{page + 1} / {pageCount}</span>
                <button type="button" className="home-reviews-page-control" onClick={() => movePage(1)} aria-label={bn ? 'পরের নির্বাচিত পর্যালোচনা' : 'Next selected reviews'}><ChevronRight aria-hidden="true" /></button>
              </div>
            )}
          </div>
        )}

        <p className="mt-4 text-xs text-white/55">
          {bn ? 'নির্বাচিত রিভিউর উৎস: ' : 'Selected review source: '}
          <a href={GOOGLE_REVIEWS_ATTRIBUTION} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">ReplyOnTheFly</a>
        </p>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/80">
          {bn ? 'আপনি আমাদের শোরুমে এলে, আপনার সৎ মতামত অন্যদের সিদ্ধান্ত নিতে সাহায্য করবে—যে কোনো অভিজ্ঞতা স্বাগত।' : 'Visited our showroom? Your honest feedback can help others decide. We welcome every perspective.'}
        </p>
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
