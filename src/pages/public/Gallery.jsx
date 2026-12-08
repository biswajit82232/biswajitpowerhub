import { LoadingRegion } from '@/components/ui/Loading';
import { Skeleton } from '@/components/ui/Skeleton';
import { Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SEO } from '@/components/common/SEO';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { EmptyState } from '@/components/ui/EmptyState';
import { SiteImage } from '@/components/common/SiteImage';
import { useLocale } from '@/context/LocaleContext';
import { useSitePhotos } from '@/context/SitePhotosContext';
import { getSiteGalleryItems } from '@/lib/siteGallery';
import { CUSTOMER_HANDOVER_PAGE } from '@/data/customerHandoverPage';

export default function Gallery() {
  const { t, locale } = useLocale();
  const { photos, loading } = useSitePhotos();
  const items = getSiteGalleryItems(photos);

  return (
    <>
      <SEO
        title="Showroom Photos | Biswajit Power Hub Berhampore"
        description="Real showroom photos from Biswajit Power Hub at Chunakhali Bus Stand, Berhampore."
        path="/gallery"
        titleTemplate={false}
      />
      <section className="bg-[#f8f9f5] py-8 sm:py-14">
        <div className="container-px mx-auto max-w-7xl">
          <Breadcrumbs
            items={[{ name: t('crumb.home'), to: '/' }, { name: t('gallery.title') }]}
            className="mb-6"
          />
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#527a3a]">Biswajit Power Hub</p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#232820] sm:text-5xl">
              {t('gallery.title')}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#60665c] sm:text-base">{t('gallery.subtitle')}</p>
          </div>

          {items.length ? (
            <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((photo, index) => (
                <li key={photo.url} className="group overflow-hidden rounded-2xl bg-white shadow-[0_12px_32px_rgba(34,43,29,0.08)] ring-1 ring-[#e8ebe4]">
                  <figure>
                    <SiteImage
                      src={photo.url}
                      alt={photo.alt}
                      width={900}
                      height={675}
                      loading={index < 2 ? 'eager' : 'lazy'}
                      optimize
                      className="aspect-[4/3] w-full bg-[#edf0e9]"
                      imgClassName="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                    />
                    <figcaption className="px-4 py-3 text-xs leading-relaxed text-[#697064]">{photo.alt}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          ) : loading ? (
            <LoadingRegion label={locale === 'bn' ? 'শোরুমের ছবি লোড হচ্ছে…' : 'Loading showroom photos'} className="mt-8">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[4/3] w-full rounded-2xl" />)}
              </div>
            </LoadingRegion>
          ) : (
            <div className="mt-8 rounded-3xl bg-white p-5 shadow-[0_12px_32px_rgba(34,43,29,0.06)] ring-1 ring-[#e8ebe4] sm:p-8">
              <EmptyState icon={Images} title={t('gallery.emptyTitle')} description={t('gallery.emptyDesc')} />
            </div>
          )}

          <p className="mt-6">
            <Link id="customer-handovers-heading" to={CUSTOMER_HANDOVER_PAGE.path} className="inline-flex min-h-11 items-center rounded-full border border-sky-200 bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-sky-100">
              {t('handover.link')}
            </Link>
          </p>

          <p className="mt-8 text-sm text-[#60665c]">
            {t('gallery.visit')}{' '}
            <Link to="/contact" className="font-semibold text-[#35572b] underline decoration-[#a9bc9a] underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527a3a]">
              {t('home.locate')}
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
