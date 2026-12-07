import { Phone, MessageCircle } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { LocateUs } from '@/components/sections/LocateUs';
import Button from '@/components/ui/Button';
import { EMICalculator } from '@/features/emi/EMICalculator';
import { EVSimulator } from '@/features/simulator/EVSimulator';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { useFinance } from '@/context/FinanceSettingsContext';
import { useSite } from '@/context/SiteSettingsContext';
import { telUrl, whatsappUrl } from '@/config/site';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { trackEvent, EVENT } from '@/lib/tracking';
import { SCOOTERS } from '@/data/scooters';
import { useLocale } from '@/context/LocaleContext';

const FINANCE_WA =
  "Hi Biswajit Power Hub, I'd like to enquire about EMI / finance options for an electric scooter.";

export default function FinancePage() {
  const { data: scooters, loading } = useAsync(() => getScooters(), []);
  const { settings } = useFinance();
  const { site } = useSite();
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
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              href={telUrl(undefined, site)}
              target="_self"
              variant="dealerPrimary"
              icon={Phone}
              onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'finance-page' })}
            >
              {t('cta.callShowroom')}
            </Button>
            <Button
              href={whatsappUrl(FINANCE_WA, site)}
              target="_blank"
              rel="noopener noreferrer"
              variant="dealerSecondary"
              icon={MessageCircle}
              onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'finance-page' })}
            >
              {t('fin.wa')}
            </Button>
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
