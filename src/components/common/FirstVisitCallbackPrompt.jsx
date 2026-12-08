import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { CallbackForm } from '@/features/leads/CallbackForm';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import {
  CALLBACK_PROMPT_DELAY_MS,
  CALLBACK_PROMPT_MAX_WAIT_MS,
  CALLBACK_PROMPT_RETRY_MS,
  intersectsViewport,
  isCallbackPromptRouteEligible,
  markCallbackPromptSeen,
  readCallbackPromptSeen,
  shouldShowCallbackPrompt,
} from '@/features/leads/callbackPrompt';

const LOGO_SRC = '/logo.png';
const LOGO_FALLBACK = '/logo-192.png';

function isVisible(element) {
  return intersectsViewport(element.getBoundingClientRect(), {
    width: window.innerWidth,
    height: window.innerHeight,
  }) && getComputedStyle(element).visibility === 'visible';
}

function getBrowserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function hasBlockingUi() {
  const hasDialog = [...document.querySelectorAll(
    '[role="dialog"], dialog[open], [data-shopper-assist], #showroom-mobile-menu:not([hidden])',
  )].some(isVisible);
  const hasVisibleForm = [...document.querySelectorAll('form')].some(isVisible);
  const inputFocused = document.activeElement?.matches?.(
    'input, textarea, select, [contenteditable="true"], :is(a[href], button, summary, [tabindex]:not([tabindex="-1"])):focus-visible',
  );
  return { hasDialog, hasVisibleForm, inputFocused };
}

/** A single delayed callback prompt shared across the public site. */
export function FirstVisitCallbackPrompt() {
  const { pathname } = useLocation();
  const { site } = useSite();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    const storage = getBrowserStorage();
    const initial = readCallbackPromptSeen(storage);
    if (!initial.available || initial.seen || !isCallbackPromptRouteEligible(pathname)) return undefined;

    const deadline = Date.now() + CALLBACK_PROMPT_MAX_WAIT_MS;
    let timer;
    const tryOpen = () => {
      const current = readCallbackPromptSeen(storage);
      if (!current.available || current.seen || Date.now() > deadline) return;
      if (!shouldShowCallbackPrompt({
        pathname,
        seen: current.seen,
        pageHidden: document.hidden,
        ...hasBlockingUi(),
      })) {
        timer = window.setTimeout(tryOpen, CALLBACK_PROMPT_RETRY_MS);
        return;
      }
      if (markCallbackPromptSeen(storage)) setOpen(true);
    };
    timer = window.setTimeout(tryOpen, CALLBACK_PROMPT_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  const dismiss = () => {
    markCallbackPromptSeen(getBrowserStorage());
    setOpen(false);
  };

  const brand = site?.name || 'Biswajit Power Hub';

  return (
    <Modal
      open={open}
      onClose={dismiss}
      ariaLabel={t('prompt.title')}
      size="sm"
      centered
      hideHeader
      className="!max-w-[22.5rem] overflow-hidden !rounded-[28px] shadow-2xl ring-1 ring-black/10 sm:!max-w-md"
    >
      <div className="relative overflow-hidden bg-white">
        <div className="relative bg-[#121417] px-5 pb-5 pt-4 text-white sm:px-6 sm:pb-6 sm:pt-5">
          <div
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{ background: 'radial-gradient(420px circle at 90% 0%, rgba(129,192,50,0.28), transparent 55%)' }}
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={dismiss}
            aria-label={t('prompt.close')}
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/90 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ec82]"
          >
            <X className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
          </button>
          <div className="relative flex items-center gap-3 pr-8">
            <img
              src={LOGO_SRC}
              alt=""
              width={48}
              height={48}
              className="h-11 w-11 rounded-xl object-contain shadow-sm ring-1 ring-white/15"
              onError={(event) => {
                if (event.currentTarget.src.includes(LOGO_FALLBACK)) return;
                event.currentTarget.src = LOGO_FALLBACK;
              }}
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-normal tracking-tight text-white sm:text-base">{brand}</p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">Berhampore · Murshidabad</p>
            </div>
          </div>
          <p className="relative mt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200">{t('prompt.kicker')}</p>
          <h2 className="relative mt-1.5 font-display text-2xl font-normal leading-tight tracking-tight text-white">{t('prompt.title')}</h2>
        </div>

        <div className="px-5 py-5 sm:px-6 sm:py-6">
          <p className="text-sm leading-relaxed text-body">{t('prompt.body')}</p>
          <div className="mt-4">
            <CallbackForm compact />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {t('prompt.privacyBefore')}{' '}
            <Link to="/privacy" onClick={dismiss} className="font-semibold text-brand-700 underline underline-offset-2 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
              {t('prompt.privacyLink')}
            </Link>
            .
          </p>
          <div className="mt-4 flex justify-end border-t border-line pt-3">
            <button
              type="button"
              onClick={dismiss}
              className="min-h-10 rounded-lg px-3 text-sm font-semibold text-muted transition hover:bg-surface-alt hover:text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              {t('prompt.notNow')}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
