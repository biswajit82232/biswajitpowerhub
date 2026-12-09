const WORKER_PATH = '/showroom-offline-sw.js';
const PRIVATE_PATH = /^\/(?:admin|api|crm|assets|\.well-known)(?:\/|$)/i;
const FILE_OR_ENCODED_PATH = /\.[a-z0-9]{1,12}$|%(?:2e|2f|5c)/i;

function onOfflineStorefrontClick(event) {
  if (navigator.onLine !== false || event.defaultPrevented || event.button !== 0
    || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!(event.target instanceof Element)) return;
  const a = event.target.closest('a[href]');
  if (!a || a.closest('form') || a.hasAttribute('download')
    || (a.target && a.target.toLowerCase() !== '_self')) return;
  const page = new URL(window.location.href);
  const next = new URL(a.href, page);
  if (next.origin !== page.origin || next.pathname === page.pathname || next.hash
    || PRIVATE_PATH.test(next.pathname) || FILE_OR_ENCODED_PATH.test(next.pathname)) return;
  const controller = navigator.serviceWorker.controller;
  if (!controller || new URL(controller.scriptURL).pathname !== WORKER_PATH) return;

  // Except for offline cross-page links, leave React navigation and unsent forms alone.
  event.preventDefault();
  window.location.assign(next.href); // Browser navigation invokes the worker offline fallback.
}

/** Make the static fallback available after a successful storefront visit. */
export function registerShowroomOffline() {
  if (typeof window === 'undefined' || PRIVATE_PATH.test(window.location.pathname)
    || !window.isSecureContext || !('serviceWorker' in navigator)) return;

  navigator.serviceWorker.register(WORKER_PATH, { scope: '/' }).catch(() => {});
  document.addEventListener('click', onOfflineStorefrontClick, { capture: true });
}
