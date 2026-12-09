import { useState } from 'react';
import { ArrowRight, BatteryCharging, Bike, CalendarDays, Check, Leaf, Recycle, Repeat2, Wind, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SEO } from '@/components/common/SEO';
import { useLocale } from '@/context/LocaleContext';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { EXCHANGE_PATH } from '@/data/exchangePage';
import { EV_MISSION_PATH, EV_MISSION_TITLE, EV_MISSION_DESCRIPTION, EV_MISSION_ART, EV_MISSION_SOURCES, evMissionCopy, estimatePetrolDisplaced } from '@/data/evMission';

const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800';
const factIcons = [Wind, Zap, Recycle];
const actions = [
  ['/test-ride-berhampore', 'tryRide', CalendarDays],
  [EXCHANGE_PATH, 'exchange', Repeat2],
  ['/service/battery', 'service', BatteryCharging],
];
const input = 'mt-2 block min-h-12 w-full rounded-xl border border-teal-200 bg-white px-3 text-base text-teal-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-800';

export default function EvMission() {
  const { locale, t } = useLocale();
  const copy = evMissionCopy(locale);
  const [distance, setDistance] = useState('60');
  const [economy, setEconomy] = useState('40');
  const [pledged, setPledged] = useState(false);
  const estimate = estimatePetrolDisplaced(distance, economy);
  const formatted = estimate === null ? '—' : new Intl.NumberFormat(locale === 'bn' ? 'bn-IN' : 'en-IN', { maximumFractionDigits: 1 }).format(estimate);
  return (
    <>
      <SEO title={EV_MISSION_TITLE} description={EV_MISSION_DESCRIPTION} path={EV_MISSION_PATH} titleTemplate={false}
        jsonLd={[breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Switch to EV mission', path: EV_MISSION_PATH }])]} />
      <section className="border-b border-teal-100 bg-gradient-to-br from-sky-100 via-white to-teal-50 text-slate-950" aria-labelledby="ev-mission-title">
        <div className="container-px py-7 sm:py-12">
          <Breadcrumbs items={[{ name: t('crumb.home'), to: '/' }, { name: copy.link }]} />
          <div className="mt-6 grid items-center gap-7 md:grid-cols-[0.92fr_1.08fr] md:gap-12">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-bold tracking-[.14em] text-teal-800"><Leaf size={17} className="shrink-0" aria-hidden="true" />{copy.eyebrow}</p>
              <h1 id="ev-mission-title" className="mb-3 mt-3 font-display text-[clamp(2.4rem,7vw,5.5rem)] leading-[1.03] tracking-tight">
                {copy.heading}<br /><span className="inline-block border-b-2 border-teal-400 pb-1 italic text-teal-800">{copy.accent}</span>
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-slate-700 sm:text-lg">{copy.intro}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href="#switch-plan" className={`${button} bg-teal-800 text-white hover:bg-teal-900`}>{copy.join}<ArrowRight size={16} aria-hidden="true" /></a>
                <Link to="/scooters" className={`${button} border border-teal-200 bg-white text-teal-950 hover:bg-teal-50`}><Bike size={17} aria-hidden="true" />{copy.explore}</Link>
              </div>
            </div>
            <figure className="overflow-hidden rounded-[1.6rem] border border-teal-200 bg-white shadow-sm">
              <img src={EV_MISSION_ART} width={720} height={450} alt="" decoding="async" className="block h-auto w-full" />
              <figcaption className="px-4 py-2.5 text-xs font-medium text-teal-900 sm:text-sm">{copy.artCaption}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="container-px py-8 sm:py-12" aria-labelledby="ev-facts">
        <h2 id="ev-facts" className="font-display text-3xl font-semibold text-heading sm:text-4xl">{copy.factsTitle}</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {copy.facts.map(([title, body], index) => {
            const Icon = factIcons[index];
            return <article key={title} className="border-t-2 border-teal-200 pt-3"><Icon className="text-teal-800" size={23} aria-hidden="true" /><h3 className="mt-3 text-lg font-bold text-heading">{title}</h3><p className="mt-1.5 leading-relaxed text-body">{body}</p></article>;
          })}
        </div>
        <p className="mt-6 border-l-2 border-teal-300 pl-4 leading-relaxed text-body">{copy.comparison}</p>
      </section>

      <section id="switch-plan" className="scroll-mt-[calc(var(--header-offset)+1rem)] border-y border-teal-100 bg-gradient-to-r from-teal-50 to-sky-50" aria-labelledby="ev-plan">
        <div className="container-px grid gap-5 py-8 md:grid-cols-[1.2fr_.8fr] sm:py-12">
          <div className="rounded-2xl border border-teal-200 bg-white p-4 sm:p-6">
            <h2 id="ev-plan" className="font-display text-2xl font-semibold text-heading sm:text-3xl">{copy.planTitle}</h2>
            <p className="mt-2 leading-relaxed text-body">{copy.planIntro}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-heading">{copy.km}<input id="ev-trip-distance" className={input} type="number" inputMode="decimal" min="0" max="1000" step="any" value={distance} aria-describedby="ev-estimate-note" onChange={(e) => setDistance(e.target.value)} /></label>
              <label className="text-sm font-semibold text-heading">{copy.economy}<input id="ev-trip-economy" className={input} type="number" inputMode="decimal" min="1" max="150" step="any" value={economy} aria-describedby="ev-estimate-note" onChange={(e) => setEconomy(e.target.value)} /></label>
            </div>
            <div className="mt-4 rounded-xl bg-teal-50 p-4 text-teal-950">
              <p className="text-sm font-semibold">{copy.estimate}</p>
              <output htmlFor="ev-trip-distance ev-trip-economy" className="mt-1 block font-display text-4xl font-bold tabular-nums">{formatted}</output>
              <p id="ev-estimate-note" className="mt-2 text-sm leading-relaxed">{estimate === null ? copy.invalid : copy.note}</p>
            </div>
          </div>
          <div className="self-center rounded-2xl border border-teal-200 bg-white/90 p-5 sm:p-6">
            <Leaf size={25} aria-hidden="true" className="text-teal-800" />
            <h2 className="mt-3 font-display text-2xl font-semibold text-heading">{copy.pledgeTitle}</h2>
            <p className="mt-2 leading-relaxed text-body">{copy.pledge}</p>
            <button type="button" aria-pressed={pledged} onClick={() => setPledged((v) => !v)} className={`${button} mt-4 border border-teal-700 text-teal-950 hover:bg-teal-50`}>
              {pledged && <Check size={17} aria-hidden="true" />}{copy.pledgeButton}
            </button>
            <p role="status" className="mt-2 text-sm font-semibold text-teal-900">{pledged ? copy.pledged : null}</p>
            <p className="mt-2 text-xs text-teal-900">{copy.pledgeNote}</p>
          </div>
        </div>
      </section>

      <section className="container-px py-8 sm:py-12" aria-labelledby="ev-next">
        <h2 id="ev-next" className="font-display text-2xl font-semibold text-heading sm:text-3xl">{copy.actionsTitle}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {actions.map(([to, label, Icon], index) => (
            <Link key={to} to={to} className="block rounded-xl border border-teal-200 bg-sky-50 p-4 text-teal-950 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-800"><Icon size={21} aria-hidden="true" /><strong className="mt-2 block">{copy[label]}</strong><span className="mt-1 block text-sm leading-relaxed">{copy.actionDescriptions[index]}</span></Link>
          ))}
        </div>
        <details className="mt-6 rounded-xl border border-teal-200 bg-white px-4 py-3 text-teal-950">
          <summary className="cursor-pointer font-semibold">{copy.sources}</summary>
          <ul className="mt-3 space-y-2 text-sm">
            {EV_MISSION_SOURCES.map(({ title, href }) => <li key={href}><a className="underline underline-offset-4" href={href}>{title}</a></li>)}
          </ul>
        </details>
      </section>
    </>
  );
}
