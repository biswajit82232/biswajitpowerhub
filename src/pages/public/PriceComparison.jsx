import { Link } from 'react-router-dom';
import { SEO } from '@/components/common/SEO';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { formatINR } from '@/lib/utils';
import { PRICE_COMPARISON as guide, PRICE_CHECKLIST, PRICE_EXAMPLES, priceGap } from '@/data/priceComparison';

const trail = [{ name: 'Home', path: '/' }, { name: guide.linkLabel, path: guide.path }];
const button = 'inline-flex min-h-11 items-center justify-center rounded-full border border-sky-200 px-4 py-2 text-center text-sm font-semibold text-slate-950 hover:bg-sky-100';

export default function PriceComparison() {
  return (
    <>
      <SEO title={guide.title} description={guide.description} path={guide.path} titleTemplate={false} jsonLd={[breadcrumbList(trail)]} />
      <DealerPageHero
        eyebrow="Berhampore buying guide"
        title={guide.heading}
        subtitle="See how our Single Light compares on published price, and what to check before you choose."
        breadcrumbs={[{ name: 'Home', to: '/' }, { name: guide.linkLabel }]}
      >
        <div className="flex flex-wrap justify-center gap-2">
          <Link className={`${button} bg-sky-100`} to="/scooters">See current scooter prices</Link>
          <Link className={`${button} bg-white`} to="/test-ride-berhampore">Book a free test ride</Link>
        </div>
      </DealerPageHero>
      <div className="container-px space-y-8 py-7 sm:space-y-12 sm:py-12">
        <section aria-labelledby="price-examples">
          <div className="mx-auto max-w-3xl text-center">
            <h2 id="price-examples" className="font-display text-2xl font-semibold text-heading sm:text-3xl">Three published prices, side by side</h2>
            <p className="mt-2 text-sm font-semibold text-body">Prices checked <time dateTime={guide.dateISO}>{guide.dateLabel}</time></p>
            <p className="mt-2 text-sm leading-relaxed text-body">{guide.note}</p>
          </div>
          <ul className="mt-5 grid gap-3 md:grid-cols-3">
            {PRICE_EXAMPLES.map((entry, index) => (
              <li key={entry.name} className={`flex min-w-0 flex-col rounded-2xl border p-5 ${index === 0 ? 'border-sky-200 bg-sky-50' : 'border-line bg-surface'}`}>
                <h3 className="text-lg font-semibold text-heading">{entry.name}</h3>
                <p className="mt-2 text-3xl font-bold tabular-nums text-slate-950">{formatINR(entry.price)}</p>
                {index > 0 && priceGap(entry) > 0 && <p className="mt-1 text-sm font-semibold text-body">{formatINR(priceGap(entry))} above the Single Light price shown</p>}
                <p className="mt-3 text-sm font-semibold text-body">{entry.battery}</p>
                <p className="mt-2 text-sm leading-relaxed text-body">{entry.basis}</p>
                <p className="mt-auto pt-3 text-sm font-semibold text-sky-900 underline underline-offset-4">
                  {index === 0 ? <Link to={entry.source}>{entry.sourceLabel}</Link> : <a href={entry.source}>{entry.sourceLabel}</a>}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <section className="mx-auto max-w-3xl rounded-2xl border border-sky-100 bg-sky-50/60 p-5 sm:p-7" aria-labelledby="quote-checklist">
          <h2 id="quote-checklist" className="font-display text-2xl font-semibold text-heading">Before you compare two quotes</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-body">
            {PRICE_CHECKLIST.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className="mt-4 text-sm text-body">Visiting from Berhampore or nearby? Bring a quote to our Chunakhali showroom and compare what each price includes.</p>
          <Link className={`${button} mt-4 bg-white`} to="/contact">Contact the showroom</Link>
        </section>
      </div>
    </>
  );
}
