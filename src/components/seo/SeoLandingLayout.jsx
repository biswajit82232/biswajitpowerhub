import { CalendarCheck, Phone, MessageCircle, Navigation } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SEO } from '@/components/common/SEO';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Reveal } from '@/components/common/Reveal';
import Button from '@/components/ui/Button';
import { SITE, whatsappUrl, telUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { SITE_FAQS } from '@/data/seoContent';
import { useLocale } from '@/context/LocaleContext';

export function ShowroomCtaRow({ from = 'seo-landing', whatsappMessage, testRideAnchor }) {
  const { site } = useSite();
  const { t } = useLocale();
  const directionsNeededInline = from === 'contact' || from === '/test-ride-berhampore';
  return (
    <div>
      <nav className="grid w-full grid-cols-3 gap-2 sm:gap-3" aria-label={t('nav.showroom')}>
        <Button
          to={testRideAnchor ? undefined : "/test-ride-berhampore"}
          href={testRideAnchor}
          target={testRideAnchor ? "_self" : undefined}
          variant="dealerSecondary"
          size="sm"
          icon={CalendarCheck}
          aria-label={t('cta.bookRide')}
          className="!h-auto min-h-[3.5rem] min-w-0 !whitespace-normal !px-1 py-2 text-[0.65rem] leading-tight sm:min-h-12 sm:!px-3 sm:text-sm"
        >
          {t('cta.testRideShort')}
        </Button>
        <Button
          href={telUrl(undefined, site)}
          target="_self"
          variant="dealerPrimary"
          size="sm"
          icon={Phone}
          aria-label={t('cta.callShowroom')}
          className="!h-auto min-h-[3.5rem] min-w-0 !whitespace-normal !px-1 py-2 text-[0.65rem] leading-tight sm:min-h-12 sm:!px-3 sm:text-sm"
          onClick={() => trackEvent(EVENT.CALL_CLICK, { from })}
        >
          {t('cta.callShort')}
        </Button>
        <Button
          href={whatsappUrl(whatsappMessage, site)}
          variant="whatsapp"
          size="sm"
          icon={MessageCircle}
          aria-label={t('cta.whatsapp')}
          className="!h-auto min-h-[3.5rem] min-w-0 !rounded-dealer !whitespace-normal !px-1 py-2 text-[0.65rem] leading-tight sm:min-h-12 sm:!px-3 sm:text-sm"
          onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from })}
        >
          {t('cta.whatsapp')}
        </Button>
      </nav>
      <a
        href={site.maps?.link || SITE.maps.link}
        onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from })}
        className={`mt-2 ${directionsNeededInline ? 'inline-flex' : 'hidden sm:inline-flex'} min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500`}
      >
        <Navigation className="h-3.5 w-3.5" aria-hidden="true" /> {t('home.getDirection')}
      </a>
    </div>
  );
}

export function FaqSection({ faqs, title }) {
  const { site } = useSite();
  const { locale, t } = useLocale();
  const list = faqs?.length ? faqs : (site.faqs?.length ? site.faqs : SITE_FAQS);
  const heading = title || t('home.faq');
  const bn = locale === 'bn';
  return (
    <section className="mt-14" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="dealer-section-title !text-left">
        {heading}
      </h2>
      <div className="mt-6 space-y-2">
        {list.map((f, i) => (
          <details
            key={f.question}
            className="group border-b border-line"
          >
            <summary className="cursor-pointer list-none px-4 py-4 font-display text-sm font-normal text-ink marker:content-none sm:text-base [&::-webkit-details-marker]:hidden">
              <span className="flex items-start justify-between gap-3">
                <span>
                  Q{i + 1}. {bn && f.bnQuestion ? f.bnQuestion : f.question}
                </span>
                <span className="shrink-0 text-brand-500 transition group-open:rotate-45">+</span>
              </span>
            </summary>
            <p className="border-t border-line px-4 py-3 text-sm leading-relaxed text-body">
              {bn && f.bnAnswer ? f.bnAnswer : f.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * Shared shell for SEO intent landing pages.
 */
export function SeoLandingLayout({
  title,
  description,
  path,
  breadcrumbs,
  h1,
  intro,
  jsonLd,
  children,
  faqs,
  showFaq = true,
  testRideAnchor,
}) {
  const { t } = useLocale();
  const { site } = useSite();
  return (
    <>
      <SEO title={title} description={description} path={path} jsonLd={jsonLd} titleTemplate={false} />
      <article>
        <header className="relative isolate overflow-hidden border-b border-[#e5e1d9] bg-[#f4f2ed]">
          <div className="pointer-events-none absolute -right-24 -top-28 -z-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(190,222,132,0.24),transparent_70%)]" aria-hidden />
          <div className="container-px pb-8 pt-6 sm:pb-12 sm:pt-9">
            <Breadcrumbs items={breadcrumbs} />
            <Reveal>
              <h1 className="mt-4 max-w-4xl font-display text-[2.15rem] font-semibold leading-[0.98] tracking-[-0.045em] text-[#171d1a] sm:mt-5 sm:text-5xl lg:text-6xl">
                {h1}
              </h1>
              {intro ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:mt-4 sm:text-base">{intro}</p>
              ) : null}
              <div className="mt-5 sm:mt-6">
                <ShowroomCtaRow from={path} testRideAnchor={testRideAnchor} />
              </div>
            </Reveal>
          </div>
        </header>

        <div className="container-px py-12 sm:py-16">
          <Reveal>
            <div className="prose-seo mx-auto max-w-[800px] space-y-5 px-0 text-body [&_p_a]:font-semibold [&_p_a]:text-ink [&_p_a]:underline-offset-2 hover:[&_p_a]:underline [&_li_a]:font-semibold [&_li_a]:text-ink [&_li_a]:underline-offset-2 hover:[&_li_a]:underline [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-ink [&_li]:leading-relaxed [&_p]:text-[0.94rem] [&_p]:leading-relaxed [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
              {children}
            </div>
          </Reveal>

          <div className="mx-auto mt-10 max-w-[800px] rounded-3xl border border-[#e7e4dc] bg-white p-5 shadow-[0_12px_32px_rgba(25,28,26,0.055)] sm:mt-12 sm:p-8">
            <p className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">{t('seo.visit')}</p>
            <p className="mt-1 text-sm text-muted">
              {t('seo.visitBefore')}
              <Link to="/scooters" className="font-semibold text-brand-600 hover:underline">
                {t('seo.allScooters')}
              </Link>
              {t('seo.visitAfter', { name: site.name || SITE.name })}
            </p>
            {showFaq ? <FaqSection faqs={faqs} /> : null}
            <div className="mt-8">
              <ShowroomCtaRow from={`${path}-bottom`} testRideAnchor={testRideAnchor} />
            </div>
          </div>
        </div>
      </article>
    </>
  );
}
