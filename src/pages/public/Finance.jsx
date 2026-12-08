import { ArrowUpRight } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { ShowroomCtaRow } from '@/components/seo/SeoLandingLayout';
import { LocateUs } from '@/components/sections/LocateUs';
import { EMICalculator } from '@/features/emi/EMICalculator';
import { EVSimulator } from '@/features/simulator/EVSimulator';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { useFinance } from '@/context/FinanceSettingsContext';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { SCOOTERS } from '@/data/scooters';
import { useLocale } from '@/context/LocaleContext';

const FINANCE_WA =
  "Hi Biswajit Power Hub, I'd like to enquire about EMI / finance options for an electric scooter.";

const BAJAJ_LIMIT_URL =
  'https://www.bajajfinserv.in/qr-code-web-page?xc=lGtTDSzKYqFXZhMtJJEVnv3zi9F5Y7oM6absbAXUi5OE2sMQD0+7PZ0S48HVL63m&utm_source=ACMS';

export default function FinancePage() {
  const { data: scooters, loading } = useAsync(() => getScooters(), []);
  const { settings } = useFinance();
  const { t } = useLocale();
  const list = scooters?.length ? scooters : SCOOTERS;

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
          <div className="mt-6 max-w-md">
            <ShowroomCtaRow from="finance-page" whatsappMessage={FINANCE_WA} />
          </div>
      </DealerPageHero>

      <section className="finance-stage-wrap">
        <div className="container-px">
          <div className="finance-stage">
            <div className="finance-stage-story">
              <p className="eyebrow">{t('fin.eyebrow')}</p>
              <h2 className="mt-3 font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{t('fin.emi')}</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">{t('fin.emiHint')}</p>
              <ul className="mt-6 space-y-3 text-sm text-white/85">
                <li>{t('fin.sub')}</li>
                <li>{t('home.factEmi')}</li>
              </ul>
            </div>
            <div className="finance-calculator-panel">
              <p className="eyebrow">{t('fin.emiHint')}</p>
              <EMICalculator scooters={list} settings={settings} />
              <p className="mt-3 text-xs leading-relaxed text-muted">{t('fin.disclaimer')}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start gap-4 rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <p className="text-sm font-semibold text-heading">{t('fin.bajajShowroom')}</p>
              <p id="bajaj-limit-note" className="mt-1 max-w-lg text-sm leading-relaxed text-body">
                {t('fin.bajajNote')}
              </p>
            </div>
            <a
              href={BAJAJ_LIMIT_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby="bajaj-limit-note"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-sky-300 bg-sky-100 px-4 py-2 text-center text-sm font-semibold leading-snug text-heading hover:bg-sky-200 sm:w-auto sm:shrink-0"
            >
              <span>{t('fin.bajajCheck')}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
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

      <LocateUs />
    </>
  );
}
