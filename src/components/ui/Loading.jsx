import { Loader2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';
import { Skeleton, ScooterCardSkeleton, ScooterDetailsSkeleton } from './Skeleton';
import './storefrontLoading.css';

export function Spinner({ className, size = 22 }) {
  return <Loader2 style={{ width: size, height: size }} className={cn('animate-spin text-brand-500', className)} />;
}

/** Keep the announcement outside the busy region so assistive tech can read it immediately. */
export function LoadingRegion({ label, children, className }) {
  return (
    <div className={className} data-loading-skeleton>
      <span className="sr-only" role="status">{label}</span>
      <div aria-busy="true"><div aria-hidden="true">{children}</div></div>
    </div>
  );
}

function TextSkeleton() {
  return (
    <div className="min-w-0 space-y-4">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-10 w-4/5 sm:h-14" />
      <Skeleton className="h-4 w-full max-w-xl" />
      <Skeleton className="h-4 w-3/5 max-w-sm" />
    </div>
  );
}

function RouteShape({ path }) {
  if (/^\/scooters\/[^/]+\/?$/.test(path)) return <ScooterDetailsSkeleton />;

  if (/^\/admin(?:\/|$)/.test(path)) {
    return (
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <TextSkeleton />
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}
        </div>
        <div className="space-y-2 rounded-2xl border border-line p-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}
        </div>
      </div>
    );
  }

  if (path === '/') {
    return (
      <div className="container-px grid min-w-0 items-center gap-5 py-7 min-[820px]:grid-cols-2 sm:py-12">
        <div className="min-w-0 space-y-5">
          <TextSkeleton />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 rounded-full" />)}
          </div>
        </div>
        <Skeleton className="aspect-square rounded-3xl sm:aspect-[4/3]" />
      </div>
    );
  }

  const catalog = /^\/(?:scooters\/?|compare\/?|gallery\/?|offers\/?)$/.test(path);
  const compact = /^\/accessories\/?$/.test(path);
  const form = /^\/(?:service|contact|finance|test-ride[^/]*|wholesale)\/?$/.test(path);
  const accessory = /^\/accessories\/[^/]+\/?$/.test(path);

  return (
    <div className="container-px space-y-6 py-6 sm:space-y-8 sm:py-10">
      <TextSkeleton />
      {catalog ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className={i === 2 ? 'hidden lg:block' : ''}><ScooterCardSkeleton /></div>)}
        </div>
      ) : compact ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}
        </div>
      ) : form || accessory ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className={accessory ? 'aspect-square' : 'h-60'} />
          <div className="space-y-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}
            <Skeleton className="h-11 w-2/5 rounded-full" />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-2/3" />
        </div>
      )}
    </div>
  );
}

/** In-flow, responsive fallback shown only while the requested route is pending. */
export function RouteLoader({ children, className, label = 'Loading page' }) {
  const { pathname } = useLocation();
  const { locale } = useLocale();
  const storefront = !/^\/admin(?:\/|$)/.test(pathname);
  const status = locale === 'bn' && storefront
    ? 'পৃষ্ঠা লোড হচ্ছে…'
    : label;
  return (
    <LoadingRegion label={status} className={cn('min-h-[55vh] w-full min-w-0', storefront && 'storefront-route-loader', className)}>
      {storefront && <div className="storefront-route-progress" aria-hidden="true" />}
      {children || <RouteShape path={pathname} />}
    </LoadingRegion>
  );
}
