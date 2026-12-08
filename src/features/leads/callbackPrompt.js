export const CALLBACK_PROMPT_STORAGE_KEY = 'bph_callback_prompt_seen_v1';
export const LEGACY_CALLBACK_PROMPT_STORAGE_KEY = 'bph_no_licence_prompt_seen';
export const CALLBACK_PROMPT_DELAY_MS = 8000;

export const CALLBACK_PROMPT_RETRY_MS = 1000;
export const CALLBACK_PROMPT_MAX_WAIT_MS = 24000;

export function intersectsViewport(rect, { width, height }) {
  return rect.width > 0 && rect.height > 0
    && rect.top < height && rect.bottom > 0 && rect.left < width && rect.right > 0;
}

const BLOCKED_ROUTES = [
  '/contact',
  '/service',
  '/privacy',
  '/terms',
  '/sales-terms',
  '/warranty-service-help',
  '/test-ride-berhampore',
  '/ad-landing',
];

export function isCallbackPromptRouteEligible(pathname = '/') {
  if (pathname.startsWith('/admin')) return false;
  return !BLOCKED_ROUTES.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function shouldShowCallbackPrompt({ pathname, seen, hasDialog, hasVisibleForm, inputFocused, pageHidden }) {
  return Boolean(
    !seen
    && isCallbackPromptRouteEligible(pathname)
    && !hasDialog
    && !hasVisibleForm
    && !inputFocused
    && !pageHidden,
  );
}

export function readCallbackPromptSeen(storage) {
  try {
    return {
      available: true,
      seen: storage.getItem(CALLBACK_PROMPT_STORAGE_KEY) === '1'
        || storage.getItem(LEGACY_CALLBACK_PROMPT_STORAGE_KEY) === '1',
    };
  } catch {
    // Suppress the popup when its first-party seen flag cannot be persisted.
    return { available: false, seen: true };
  }
}

export function markCallbackPromptSeen(storage) {
  try {
    storage.setItem(CALLBACK_PROMPT_STORAGE_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

export function callbackAnalyticsMetadata({ interest } = {}) {
  return interest ? { hasInterest: true } : {};
}
