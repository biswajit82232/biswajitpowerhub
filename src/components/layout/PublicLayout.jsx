import { lazyRetry as lazy } from '@/lib/lazyRetry';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { MobileLocalCTA } from '@/components/common/MobileLocalCTA';
import { BootIntro } from '@/components/common/BootIntro';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { ErrorBoundary, SoftBoundary } from '@/components/common/ErrorBoundary';
import { RouteLoader } from '@/components/ui/Loading';
import { usePageTracking } from '@/hooks/usePageTracking';

const FirstVisitNoLicencePrompt = lazy(() =>
  import('@/components/common/FirstVisitNoLicencePrompt').then((m) => ({
    default: m.FirstVisitNoLicencePrompt,
  })),
);

const SmartAssist = lazy(() =>
  import('@/components/engagement/SmartAssist').then((m) => ({
    default: m.SmartAssist,
  })),
);

const SmartAssistDesktopHint = lazy(() =>
  import('@/components/engagement/SmartAssist').then((m) => ({
    default: m.SmartAssistDesktopHint,
  })),
);

function FadeOutlet() {
  const location = useLocation();
  const isFirst = useRef(true);
  const ref = useRef(null);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    const el = ref.current;
    if (!el) return;
    el.classList.remove('animate-page-fade-in');
    void el.offsetHeight;
    el.classList.add('animate-page-fade-in');
  }, [location.pathname]);

  return (
    <div ref={ref} className="min-w-0">
      <Outlet />
    </div>
  );
}

function DeferredFirstVisitPrompt() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idleId;
    let timeoutId;
    const enable = () => setReady(true);
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(enable, { timeout: 8000 });
    } else {
      timeoutId = window.setTimeout(enable, 4000);
    }
    return () => {
      if (idleId != null && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      if (timeoutId != null) window.clearTimeout(timeoutId);
    };
  }, []);
  if (!ready) return null;
  return (
    <SoftBoundary>
      <Suspense fallback={null}>
        <FirstVisitNoLicencePrompt />
      </Suspense>
    </SoftBoundary>
  );
}

export function PublicLayout() {
  usePageTracking();
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen min-w-0 w-full flex-col overflow-x-clip">
      <GoogleAnalytics />
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-card focus:outline-none"
      >
        Skip to content
      </a>
      <BootIntro />
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="min-w-0 flex-1 overflow-x-clip pt-[var(--header-offset)] pb-[calc(4.5rem+env(safe-area-inset-bottom))] outline-none lg:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<RouteLoader label="Loading page" />}>
            <FadeOutlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <SoftBoundary>
        <Footer />
      </SoftBoundary>
      {!/^\/scooters\/[^/]+/.test(pathname) && (
        <SoftBoundary>
          <MobileLocalCTA />
        </SoftBoundary>
      )}
      <SoftBoundary>
        <Suspense fallback={null}>
          <SmartAssist />
        </Suspense>
      </SoftBoundary>
      <SoftBoundary>
        <Suspense fallback={null}>
          <SmartAssistDesktopHint />
        </Suspense>
      </SoftBoundary>
      <DeferredFirstVisitPrompt />
    </div>
  );
}
