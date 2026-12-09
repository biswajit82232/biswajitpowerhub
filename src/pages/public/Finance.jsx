import { ExchangeLink } from '@/components/common/ExchangeLink';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { LoadingRegion } from '@/components/ui/Loading';
import { Skeleton } from '@/components/ui/Skeleton';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { ShowroomCtaRow } from '@/components/seo/SeoLandingLayout';
import { LocateUs } from '@/components/sections/LocateUs';
import { EMICalculator } from '@/features/emi/EMICalculator';
import { EVSimulator } from '@/features/simulator/EVSimulator';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { useFinance } from '@/context/FinanceSettingsContext';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { whatsappUrl } from '@/config/site';

const FINANCE_WA =
  "Hi Biswajit Power Hub, I'd like to enquire about EMI / finance options for an electric scooter.";

const BAJAJ_LIMIT_URL =
  'https://www.bajajfinserv.in/qr-code-web-page?xc=lGtTDSzKYqFXZhMtJJEVnv3zi9F5Y7oM6absbAXUi5OE2sMQD0+7PZ0S48HVL63m&utm_source=ACMS';

export default function FinancePage() {
  const { data: scooters, loading, error, refetch } = useAsync(() => getScooters(), []);
  const { settings } = useFinance();
  const { t, locale } = useLocale();
  const { site } = useSite();
  const list = scooters || [];
  const { hash } = useLocation();

  useEffect(() => {
    if (hash !== '#emi-calculator') return;
    const target = document.getElementById('emi-calculator');
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const jsonLd = breadcrumbList([
    { name: 'Home', path: '/' },
    { name: 'Finance', path: '/finance' },
  ]);

  return (
    <>
      <SEO
        title="Finance & EMI | Biswajit Power Hub Berhampore"
        description="Easy EMI and finance options for electric scooters at Biswajit Power Hub, Berhampore. Calculate savings vs petrol."
        path="/finance"
        jsonLd={[jsonLd]}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow={t('fin.eyebrow')}
        title={t('fin.h1')}
        subtitle={t('fin.sub')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.finance') }]}
      >
          <div className="w-full">
            <ShowroomCtaRow from="finance-page" whatsappMessage={FINANCE_WA} />
          </div>
      </DealerPageHero>

      <section className="finance-stage-wrap">
        <div className="container-px">
          <div className="finance-stage">
            <div id="emi-calculator" tabIndex={-1} className="finance-calculator-panel scroll-mt-[calc(var(--header-offset)+1rem)]">
              <p className="eyebrow">{t('fin.emiHint')}</p>
              {
                loading ? (
                  <LoadingRegion label={locale === 'bn' ? 'দাম লোড হচ্ছে…' : 'Loading scooter prices…'}>
                    <Skeleton className="my-4 h-36 w-full" />
                  </LoadingRegion>
                ) : error ? (
                  <div className="mt-3 space-y-2 text-sm" role="status">
                    <p>{locale === 'bn' ? 'স্কুটারের দাম লোড করা যায়নি।' : 'Scooter prices couldn’t load.'}</p>
                    <button type="button" className="min-h-11 font-semibold underline" onClick={() => { void refetch(); }}>
                      {locale === 'bn' ? 'আবার চেষ্টা করুন' : 'Try again'}
                    </button>
                  </div>
                ) : <EMICalculator scooters={list} settings={settings} />
              }
            </div>
            <div className="finance-stage-story">
              <p className="eyebrow">{t('fin.eyebrow')}</p>
              <h2 className="mt-3 font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{t('fin.emi')}</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">{t('fin.emiHint')}</p>
              <ul className="mt-6 space-y-3 text-sm text-white/85">
                <li>{t('fin.sub')}</li>
                <li>{t('home.factEmi')}</li>
              </ul>
            </div>
          </div>
          <section
            aria-labelledby="showroom-finance-title"
            className="mt-6 rounded-[1.75rem] border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-teal-50 p-4 sm:p-8 lg:p-10"
          >
            <h2 id="showroom-finance-title" className="max-w-3xl font-display text-2xl font-semibold leading-tight text-heading sm:text-3xl lg:text-4xl">
              {t('fin.bajajShowroom')}
            </h2>
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <article className="flex min-w-0 flex-col items-start gap-4 rounded-2xl border border-sky-200 bg-white p-4 sm:p-6">
                {/* Unchanged white brand artwork from Bajaj Finserv’s official CDN. */}
                <div className="inline-flex rounded-xl bg-[#276e93] px-3 py-1.5 sm:px-4 sm:py-2">
                  <img
                    src="/bajaj-finserv-logo.png"
                    alt="Bajaj Finserv"
                    width={244}
                    height={96}
                    loading="lazy"
                    decoding="async"
                    className="h-auto w-28 max-w-full object-contain sm:w-36"
                  />
                </div>
                <h3 className="font-display text-xl font-semibold text-heading">{t('fin.bajajName')}</h3>
                <p id="bajaj-limit-note" className="max-w-lg text-sm leading-relaxed text-body">
                  {t('fin.bajajNote')}
                </p>
                <a
                  href={BAJAJ_LIMIT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-describedby="bajaj-limit-note"
                  className="mt-auto inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-sky-300 bg-sky-100 px-4 py-2 text-center text-sm font-semibold leading-snug text-heading hover:bg-sky-200 sm:w-auto"
                >
                  <span>{t('fin.bajajCheck')}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </article>
              <article className="flex min-w-0 flex-col items-start gap-4 rounded-2xl border border-teal-200 bg-white p-4 sm:p-6">
                <h3 className="font-display text-xl font-semibold text-heading">{t('fin.akasaName')}</h3>
                <p id="akasa-finance-note" className="max-w-lg text-sm leading-relaxed text-body">
                  {t('fin.akasaNote')}
                </p>
                <a
                  href={whatsappUrl(t('fin.akasaMessage'), site)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-describedby="akasa-finance-note"
                  className="mt-auto inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-4 py-2 text-center text-sm font-semibold leading-snug text-heading hover:bg-teal-100 sm:w-auto"
                >
                  <span>{t('fin.akasaAsk')}</span>
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </article>
            </div>
          </section>
        </div>
      </section>

      <section id="simulator" className="scroll-mt-[var(--header-offset)] border-t border-line bg-surface-alt py-10 sm:py-14">
        <div className="container-px">
          <h2 className="dealer-section-title">{t('fin.save')}</h2>
          <p className="mt-2 max-w-xl text-sm text-muted">
            {t('fin.saveHint')}
          </p>
          <div className="mt-8">
            <EVSimulator scooters={list} settings={settings} loading={loading} />
          </div>
        </div>
      </section>

      <div className="container-px flex justify-center py-3"><ExchangeLink /></div>

      <LocateUs />
    </>
  );
}
