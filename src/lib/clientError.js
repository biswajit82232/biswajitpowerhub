/**
 * Fire-and-forget client error ingest. Never throws; never includes PII.
 */
const recent = [];
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;

function allow() {
  const now = Date.now();
  while (recent.length && now - recent[0] > WINDOW_MS) recent.shift();
  if (recent.length >= MAX_PER_WINDOW) return false;
  recent.push(now);
  return true;
}

export function reportClientError(info = {}) {
  if (typeof window === 'undefined' || !allow()) return;

  try {
    // Never transmit errors, stack traces, URLs, or form values.
    const source = info.source === 'error-boundary' ? 'error-boundary' : 'unhandledrejection';
    const area = /^\/admin(?:\/|$)/.test(window.location.pathname) ? 'admin' : 'storefront';
    const body = JSON.stringify({ source, area });
    if (navigator.sendBeacon) {
      if (navigator.sendBeacon('/api/client-error', new Blob([body], { type: 'application/json' }))) return;
    }
    fetch('/api/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* ignore */
  }
}
