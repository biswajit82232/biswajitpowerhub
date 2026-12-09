import { Wrench, ShieldCheck, BatteryCharging, Check } from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { LocateUs } from '@/components/sections/LocateUs';
import Button from '@/components/ui/Button';
import { BATTERY_SERVICE_PATH } from '@/features/leads/batteryServiceBooking';
import { ServiceBookingForm } from '@/features/leads/ServiceBookingForm';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { PREMIUM_PERKS, telUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { trackEvent, EVENT } from '@/lib/tracking';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { useLocale } from '@/context/LocaleContext';

const ICONS = {
  servicing: Wrench,
  warranty: ShieldCheck,
  batteryUpgrade: BatteryCharging,
};

export default function Service() {
  const { site } = useSite();
  const { t } = useLocale();
  const { data: scooters } = useAsync(() => getScooters(), []);
  const perks = site.perks?.length ? site.perks : PREMIUM_PERKS;
  const batteryTagline = site.batteryUpgradeTagline;
  const jsonLd = breadcrumbList([
    { name: 'Home', path: '/' },
    { name: 'Service', path: '/service' },
  ]);

  return (
    <>
      <SEO
        title="Service & Battery Upgrades | Biswajit Power Hub"
        description="Book free 1st, 2nd or 3rd scooter servicing, or paid repairs at Biswajit Power Hub, Chunakhali Bus Stand, Berhampore. Battery upgrades available."
        path="/service"
        jsonLd={[jsonLd]}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow={t('svc.pageEyebrow')}
        title={t('svc.pageH1')}
        subtitle={t('svc.pageSub')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('nav.service') }]}
      >
        <div className="flex flex-wrap justify-center gap-2">
          <Button href="#book" target="_self" variant="dealerPrimary">
            {t('svc.bookOnlineCta')}
          </Button>
          <Button to={BATTERY_SERVICE_PATH} variant="dealerSecondary">
            {t('batteryService.label')}
          </Button>
        </div>
      </DealerPageHero>

      <section className="bg-white py-10 sm:py-14">
        <div className="container-px">
          <div
            id="book"
            className="service-booking-layout scroll-mt-24 grid gap-4 lg:grid-cols-5 lg:gap-8"
          >
            <div className="service-booking-copy lg:col-span-2">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#c8ec82]">{t('svc.bookOnline')}</p>
              <h2 className="mt-2 font-display text-2xl font-normal tracking-tight text-white">
                {t('svc.bookH2')}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-body">{t('svc.bookBody')}</p>
            </div>
            <div className="min-w-0 rounded-2xl bg-white p-4 text-ink ring-1 ring-line shadow-soft sm:p-6 lg:col-span-3">
              <ServiceBookingForm scooters={scooters || []} />
            </div>
            <div className="lg:col-span-5">
              <ul className="grid gap-2 sm:grid-cols-3">
                {['svc.bullet1', 'svc.bullet2', 'svc.bullet3'].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-white/80">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#c8ec82]" />
                    {t(item)}
                  </li>
                ))}
              </ul>
              <Button
                href={telUrl(undefined, site)}
                target="_self"
                variant="dealerSecondary"
                className="mt-4"
                onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'service-book' })}
              >
                {t('svc.orCall')}
              </Button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {perks.map((p) => {
              const Icon = ICONS[p.id] || Wrench;
              return (
                <article key={p.id} className="rounded-[24px] bg-[#F6F7F4] p-6 text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ink/15 text-ink">
                    <Icon className="h-7 w-7" strokeWidth={1.5} />
                  </span>
                  <h2 className="mt-4 font-display text-base font-normal tracking-tight text-ink">
                    {p.title}
                  </h2>
                  <p className="mt-2 text-sm text-body">{p.desc}</p>
                </article>
              );
            })}
          </div>

          <div className="mt-12 rounded-[28px] bg-[#F6F7F4] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-normal tracking-tight text-ink">{t('svc.batteryH2')}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-body">{batteryTagline}</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {['svc.bat1', 'svc.bat2', 'svc.bat3', 'svc.bat4'].map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-body">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  {t(item)}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button to="/battery-upgrade-berhampore" variant="dealerPrimary">
                {t('svc.learnMore')}
              </Button>
              <Button href="#book" target="_self" variant="dealerSecondary">
                {t('form.bookService')}
              </Button>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-xl font-normal tracking-tight text-ink">{t('warranty.title')}</h2>
              <p className="mt-1 text-sm leading-relaxed text-body">{t('warranty.intro')}</p>
            </div>
            <Button to="/warranty-service-help" variant="dealerSecondary" className="shrink-0">{t('warranty.title')}</Button>
          </div>
        </div>
      </section>

      <LocateUs />
    </>
  );
}
