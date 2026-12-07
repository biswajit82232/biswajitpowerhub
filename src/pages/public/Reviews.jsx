import { SEO } from '@/components/common/SEO';
import { Reveal, RevealGroup, RevealItem } from '@/components/common/Reveal';
import { DealerPageHero } from '@/components/common/DealerPageHero';
import Button from '@/components/ui/Button';
import { ReviewCard } from '@/features/reviews/ReviewCard';
import { ReviewForm } from '@/features/reviews/ReviewForm';
import { ReviewCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAsync } from '@/hooks/useAsync';
import { getApprovedReviews } from '@/features/reviews/reviewService';
import { getScooters } from '@/features/scooters/scooterService';
import { breadcrumbList } from '@/lib/schemaHelpers';
import { useSite } from '@/context/SiteSettingsContext';
import { Star, PenLine, ChevronDown, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocale } from '@/context/LocaleContext';

const PAGE_SIZE = 10;

export default function Reviews() {
  const { site } = useSite();
  const { t } = useLocale();
  const { data: reviews, loading } = useAsync(() => getApprovedReviews(), []);
  const { data: scooters } = useAsync(() => getScooters(), []);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const displayReviews = useMemo(() => {
    return reviews || [];
  }, [reviews]);

  const visibleReviews = useMemo(
    () => (displayReviews || []).slice(0, visibleCount),
    [displayReviews, visibleCount],
  );

  const hasMore = (displayReviews?.length || 0) > visibleCount;
  const remaining = Math.max(0, (displayReviews?.length || 0) - visibleCount);

  const reviewSchemas = useMemo(() => {
    const crumbs = breadcrumbList([
      { name: 'Home', path: '/' },
      { name: 'Our Community', path: '/community' },
    ]);
    return [crumbs];
  }, []);

  return (
    <>
      <SEO
        title="Our Community — Biswajit Power Hub, Berhampore"
        description="Join the Biswajit Power Hub community in Berhampore, Murshidabad. Rider stories, showroom tips, and experiences from Chunakhali customers."
        path="/community"
        jsonLd={reviewSchemas}
        titleTemplate={false}
      />

      <DealerPageHero
        eyebrow={t('com.eyebrow')}
        title={t('com.h1')}
        subtitle={t('com.sub')}
        breadcrumbs={[{ name: t('crumb.home'), to: '/' }, { name: t('com.h1') }]}
      >
        {displayReviews.length > 0 ? (
          <p className="mt-4 text-sm text-white/70">{t('com.stories', { n: displayReviews.length })}</p>
        ) : null}
      </DealerPageHero>

      <div className="container-px py-10 sm:py-12">
        <h2 className="dealer-section-title !text-left">{t('com.says')}</h2>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-body sm:text-base">
          Compare scooter options, try a ride, and ask our showroom team about EMI, battery choices, or service support at Chunakhali Bus Stand.
        </p>

        <div className="mt-8">
          {loading && !displayReviews?.length ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <ReviewCardSkeleton key={i} />
              ))}
            </div>
          ) : !displayReviews?.length ? (
            <EmptyState
              icon={Users}
              title="Be the first in Our Community"
              description="Share your experience below and help other Berhampore riders."
            />
          ) : (
            <>
              <RevealGroup className="grid gap-6 sm:grid-cols-2">
                {visibleReviews.map((r) => (
                  <RevealItem key={r.id}>
                    <ReviewCard review={r} className="h-full" />
                  </RevealItem>
                ))}
              </RevealGroup>

              {hasMore && (
                <div className="mt-10 flex justify-center">
                  <Button
                    variant="dealerSecondary"
                    size="md"
                    icon={ChevronDown}
                    className="min-h-12"
                    onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                  >
                    Load More Stories ({remaining} left)
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <Reveal className="mx-auto mt-14 max-w-xl">
          <h2 className="dealer-section-title !text-left">{t('com.join')}</h2>
          <div className="mt-6 border border-line bg-surface-alt p-5 sm:p-6">
            <p className="text-sm font-medium tracking-tight text-ink">{t('com.google')}</p>
            <p className="mt-1 text-sm text-body">
              Bought from our Chunakhali showroom? Your Google review helps other Berhampore and
              Murshidabad riders find Biswajit Power Hub.
            </p>
            <Button
              href={site.maps.reviewLink}
              variant="dealerPrimary"
              className="mt-4 min-h-12"
              icon={Star}
            >
              {t('com.googleCta')}
            </Button>
          </div>
          <div className="mt-6 border border-line bg-white p-6 shadow-soft sm:p-7">
            <h3 className="flex items-center gap-2 font-display text-lg font-normal tracking-tight text-ink">
              <PenLine className="h-5 w-5 text-brand-500" /> {t('com.shareTitle')}
            </h3>
            <p className="mt-1 text-sm text-muted">
              Tell your story here. Community posts are held as{' '}
              <strong className="font-semibold text-ink">pending</strong> until our team approves them.
            </p>
            <div className="mt-5">
              <ReviewForm scooters={scooters || []} />
            </div>
          </div>
        </Reveal>
      </div>
    </>
  );
}
