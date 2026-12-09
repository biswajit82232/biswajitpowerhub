import { Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import { SEO } from '@/components/common/SEO';
import { SiteImage } from '@/components/common/SiteImage';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingRegion } from '@/components/ui/Loading';
import { Skeleton } from '@/components/ui/Skeleton';
import { useLocale } from '@/context/LocaleContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { CUSTOMER_HANDOVER_PAGE as page } from '@/data/customerHandoverPage';
import { getLatestCustomerHandovers } from '@/lib/customerHandovers';
import { breadcrumbList } from '@/lib/schemaHelpers';

const schema = breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Customer Handovers', path: page.path }]);

function HandoverCard({ item, t, first }) {
  const model = item.modelName || item.modelId;
  // Preserve the full portrait or landscape photo in a predictable space.
  const hasSize = item.width > 1 && item.height > 1;
  const ratio = hasSize ? Math.max(0.75, Math.min(1.5, item.width / item.height)) : 4 / 3;
  return (
    <li className="min-w-0 overflow-hidden rounded-2xl bg-surface ring-1 ring-line shadow-soft">
      <figure>
        <div className="relative overflow-hidden bg-sky-50 p-2" style={{ aspectRatio: ratio }}>
          <div className="absolute inset-2">
            <SiteImage
              src={item.imageUrl}
              alt={`${model} ${t('handover.publicAlt')}`}
              width={hasSize ? item.width : 800}
              height={hasSize ? item.height : 600}
              loading={first ? 'eager' : 'lazy'}
              optimize={false}
              preserveRatio
              className="h-full w-full rounded-xl"
              imgClassName="!object-contain"
              placeholderLabel={t('handover.imageUnavailable')}
            />
          </div>
        </div>
        <figcaption className="px-4 py-3 text-sm leading-relaxed text-body">
          <span className="font-semibold text-heading">{model}</span>
          {item.caption && <span className="mt-1 block break-words">{item.caption}</span>}
        </figcaption>
      </figure>
    </li>
  );
}

export default function CustomerHandovers() {
  const { t } = useLocale();
  const { photos, loading } = useSitePhotos();
  const items = getLatestCustomerHandovers(photos?.customerHandovers);
  const grid = 'grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3';
  const cta = 'inline-flex min-h-11 items-center justify-center rounded-full border border-sky-200 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-100';

  return (
    <>
      <SEO title={page.title} description={page.description} path={page.path} jsonLd={[schema]} titleTemplate={false} />
      <DealerPageHero
        eyebrow={t('handover.eyebrow')}
        title={t('handover.title')}
        subtitle={t('handover.subtitle')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('handover.link') }]}
      >
        <div className="flex flex-wrap gap-2">
          <Link className={`${cta} bg-sky-100`} to="/test-ride-berhampore">{t('cta.testRideShort')}</Link>
          <Link className={`${cta} bg-white`} to="/gallery">{t('gallery.title')}</Link>
        </div>
      </DealerPageHero>

      <section className="container-px py-7 sm:py-11" aria-labelledby="handover-feed-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="handover-feed-heading" className="text-xl font-semibold text-heading sm:text-2xl">{t('handover.latest')}</h2>
          {items.length > 0 && <p className="text-sm text-muted">{t('handover.newestFirst')}</p>}
        </div>
        {items.length ? (
          <ul className={grid}>
            {items.map((item, index) => <HandoverCard key={item.id} item={item} t={t} first={index === 0} />)}
          </ul>
        ) : loading ? (
          <LoadingRegion label={t('handover.loading')}>
            <div className={grid}>
              {[0, 1, 2].map((index) => <Skeleton key={index} className="aspect-[4/3] w-full rounded-2xl" />)}
            </div>
          </LoadingRegion>
        ) : (
          <div className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
            <EmptyState icon={Images} title={t('handover.emptyTitle')} description={t('handover.emptyDesc')} />
          </div>
        )}
      </section>
    </>
  );
}
