import { BatteryCharging, Bike, MessageCircle, Phone, Wrench } from 'lucide-react';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { SEO } from '@/components/common/SEO';
import { telUrl, whatsappUrl } from '@/config/site';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { breadcrumbList } from '@/lib/schemaHelpers';

const categories = [
  { key: 'scooters', icon: Bike },
  { key: 'batteries', icon: BatteryCharging },
  { key: 'parts', icon: Wrench },
];

const title = 'Electric Scooter, Battery & Parts Wholesale | Biswajit Power Hub';
const description = 'Enquire about wholesale electric scooters, batteries and spare parts at Biswajit Power Hub in Berhampore, Murshidabad. Contact the showroom for pricing and availability.';
const schema = breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Wholesale', path: '/wholesale' }]);
const cta = 'inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-center text-sm font-semibold leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2';

export default function Wholesale() {
  const { site } = useSite();
  const { t } = useLocale();
  return (
    <>
      <SEO title={title} description={description} path="/wholesale" jsonLd={[schema]} titleTemplate={false} />
      <DealerPageHero
        eyebrow={t('wholesale.eyebrow')}
        title={t('wholesale.title')}
        subtitle={t('wholesale.subtitle')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('footer.wholesale') }]}
      >
        <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-2.5">
          <a href={whatsappUrl(t('wholesale.message'), site)} target="_blank" rel="noopener noreferrer" className={`${cta} border-sky-200 bg-sky-100 text-slate-950 hover:bg-sky-200`}>
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('wholesale.whatsapp')}</span>
          </a>
          <a href={telUrl(undefined, site)} className={`${cta} border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}>
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('wholesale.call')}</span>
          </a>
        </div>
      </DealerPageHero>
      <section className="container-px py-9 sm:py-12" aria-labelledby="wholesale-categories">
        <h2 id="wholesale-categories" className="font-display text-2xl font-semibold text-heading sm:text-3xl">{t('wholesale.categories')}</h2>
        <ul className="mt-5 grid gap-3 md:grid-cols-3">
          {categories.map(({ key, icon: Icon }) => (
            <li key={key} className="min-w-0 rounded-2xl border border-sky-200 bg-sky-50 p-5 text-slate-900">
              <Icon className="h-6 w-6 text-sky-800" aria-hidden="true" />
              <h3 className="mt-3 text-lg font-semibold">{t(`wholesale.${key}`)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{t(`wholesale.${key}Detail`)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-heading">{t('wholesale.tellTitle')}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-body">{t('wholesale.tellBody')}</p>
        </div>
      </section>
    </>
  );
}
