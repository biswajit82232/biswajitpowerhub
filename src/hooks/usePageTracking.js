import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackEvent, EVENT } from '@/lib/tracking';
import { captureFromLocation } from '@/lib/attribution';

/** Fire a page_view event on every route change. Capture UTM first. */
export function usePageTracking() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    captureFromLocation({ pathname, search });
    trackEvent(EVENT.PAGE_VIEW, { path: pathname });
  }, [pathname, search]);
}
