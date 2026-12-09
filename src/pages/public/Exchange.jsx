import { ArrowRight, Bike, ClipboardCheck, Fuel, MapPin, MessageCircle, Phone, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SEO } from '@/components/common/SEO';
import { SiteImage } from '@/components/common/SiteImage';
import { useLocale } from '@/context/LocaleContext';
import { useSite } from '@/context/SiteSettingsContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { telUrl, whatsappUrl } from '@/config/site';
import { EXCHANGE_DESCRIPTION, EXCHANGE_PATH, EXCHANGE_TITLE, exchangeCopy } from '@/data/exchangePage';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { HomeSketchArrow, HomeSketchLine } from '@/components/sections/HomeSketch';
import '@/components/sections/showroomHero.css';

const button = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-center text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800';
const icons = [MessageCircle, ClipboardCheck, Zap];

export default function Exchange() {
  const { locale, t } = useLocale();
  const { site } = useSite();
  const { photos } = useSitePhotos();
  const copy = exchangeCopy(locale);
  const photo = photos?.exchange;
  return (
    <>
      <SEO title={EXCHANGE_TITLE} description={EXCHANGE_DESCRIPTION} path={EXCHANGE_PATH} titleTemplate={false} jsonLd={[breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Petrol bike and scooty exchange', path: EXCHANGE_PATH }])]} />
      <section className="overflow-hidden border-b border-sky-200 bg-gradient-to-br from-sky-100 via-white to-teal-100 text-slate-950" aria-labelledby="exchange-title">
        <div className="container-px py-8 sm:py-14">
          <Breadcrumbs items={[{ name: t('crumb.home'), to: '/' }, { name: copy.short }]} />
          <div className="mt-5 grid min-w-0 items-center gap-8 md:grid-cols-[1fr_0.95fr] lg:gap-12">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-800">{copy.label}</p>
              <h1 id="exchange-title" className="mt-3 font-display text-[clamp(2.25rem,7vw,5.25rem)] leading-[1.02] tracking-tight">
                {copy.lead}<br />
                <span className="exchange-title-accent relative inline-block pb-3 pr-2 text-teal-800">
                  {copy.accent}<HomeSketchLine className="absolute -bottom-0.5 left-0 h-3 w-full text-teal-500" />
                </span>
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-700 sm:text-lg">{copy.intro}</p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <a className={`${button} border-teal-800 bg-teal-800 text-white hover:bg-teal-900`} href={whatsappUrl(copy.message, site)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />{copy.ask}
                </a>
                <a className={`${button} border-slate-300 bg-white text-slate-950 hover:bg-sky-50`} href={telUrl(undefined, site)}>
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />{copy.call}
                </a>
              </div>
            </div>
            <div className="min-w-0">
              {photo?.url ? (
                <SiteImage key={photo.url} src={photo.url} alt={photo.alt} width={1200} height={800} optimize={false} preserveRatio className="rounded-[1.75rem] border border-sky-200 bg-white/70 shadow-sm" imgClassName="!h-auto" />
              ) : (
                <div className="flex min-h-44 flex-wrap items-center justify-center gap-4 rounded-[1.75rem] border border-sky-200 bg-white/65 p-4 text-center sm:min-h-64 sm:p-8" aria-label={copy.photo}>
                  <div className="flex max-w-28 flex-col items-center gap-2 text-sm font-semibold text-slate-700"><Fuel className="h-10 w-10" aria-hidden="true" />{copy.old}</div>
                  <span className="text-teal-700 [&>svg]:h-10 [&>svg]:w-10"><HomeSketchArrow /></span>
                  <div className="flex max-w-28 flex-col items-center gap-2 text-sm font-bold text-teal-900"><Bike className="h-10 w-10" aria-hidden="true" />{copy.next}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      <section className="container-px py-10 sm:py-14" aria-labelledby="exchange-steps">
        <h2 id="exchange-steps" className="font-display text-3xl font-semibold text-heading sm:text-4xl">{copy.process}</h2>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {copy.steps.map(([title, body], i) => {
            const Icon = icons[i];
            return <li key={title} className="min-w-0 border-t-2 border-teal-200 pt-4"><Icon className="h-6 w-6 text-teal-800" aria-hidden="true" /><h3 className="mt-3 text-lg font-bold text-heading">{i + 1}. {title}</h3><p className="mt-1.5 text-sm leading-relaxed text-body">{body}</p></li>;
          })}
        </ol>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[[copy.value, copy.valueBody], [copy.electric, copy.electricBody]].map(([title, body]) => (
            <div className="rounded-2xl border border-sky-100 bg-sky-50 p-5 text-slate-950 sm:p-6" key={title}>
              <h2 className="text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-700">{body}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="container-px pb-10 sm:pb-14" aria-labelledby="exchange-faq">
        <h2 id="exchange-faq" className="font-display text-3xl font-semibold text-heading">{copy.faqTitle}</h2>
        <dl className="mt-3 divide-y divide-line border-y border-line">
          {copy.faqs.map(([question, answer]) => <div className="py-4" key={question}><dt className="font-bold text-heading">{question}</dt><dd className="mt-1 text-sm leading-relaxed text-body">{answer}</dd></div>)}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link className={`${button} border-teal-800 bg-teal-800 text-white hover:bg-teal-900`} to="/scooters">{copy.models}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link>
          <Link className={`${button} border-sky-200 bg-sky-50 text-sky-950 hover:bg-sky-100`} to="/contact#how-to-find-us"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />{copy.visit}</Link>
        </div>
      </section>
    </>
  );
}
