import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { MobileLocalCTA } from '@/components/common/MobileLocalCTA';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { RouteLoader } from '@/components/ui/Loading';
import { usePageTracking } from '@/hooks/usePageTracking';

/** Minimal layout for ads landing — no header/footer nav */
export function BareAdsLayout() {
  usePageTracking();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen min-w-0 w-full overflow-x-clip">
      <GoogleAnalytics />
      <ScrollToTop />
      <div className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<RouteLoader label="Loading" />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </div>
      <MobileLocalCTA />
    </div>
  );
}
