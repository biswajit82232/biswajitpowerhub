import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HelpCircle, MessageCircle, MapPin, X, Sparkles, Bike, ChevronRight,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { useShopperIntelligence } from '@/hooks/useShopperIntelligence';
import {
  ACTION,
  buildSmartWhatsappMessage,
  dismissAction,
} from '@/lib/shopperIntelligence';
import { whatsappUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { formatINR } from '@/lib/utils';
import { trackEvent, EVENT } from '@/lib/tracking';
import { EASE_OUT } from '@/lib/motion';
import { getVerifiedStartingPrice } from '@/lib/verifiedPricing';

const QUIZ_STEPS = [
  {
    key: 'budget',
    question: 'What’s your rough budget?',
    options: [
      { id: 'under40', label: 'Under ₹40k' },
      { id: '40to50', label: '₹40–50k' },
      { id: 'flex', label: 'Flexible' },
    ],
  },
  {
    key: 'use',
    question: 'How will you mostly ride?',
    options: [
      { id: 'short', label: 'Short town hops' },
      { id: 'daily', label: 'Daily commute' },
      { id: 'long', label: 'Longer Murshidabad trips' },
    ],
  },
  {
    key: 'licence',
    question: 'Need a no-licence model?',
    options: [
      { id: 'no', label: 'Yes — no licence' },
      { id: 'any', label: 'Either is fine' },
    ],
  },
];

function Shell({ children, onClose, title }) {
  return (
    <motion.div
      data-shopper-assist="true"
      className="pointer-events-none fixed inset-x-0 z-[9996] flex justify-center px-3 lg:hidden bottom-[calc(5.25rem+env(safe-area-inset-bottom))]"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={{ duration: 0.35, ease: EASE_OUT }}
    >
      <div className="pointer-events-auto w-full max-w-md overflow-hidden rounded-[24px] bg-white shadow-[0_18px_50px_rgba(15,23,42,0.22)] ring-1 ring-black/10">
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-600">Showroom guide</p>
            <p className="mt-0.5 font-display text-base font-normal tracking-tight text-ink">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tap-target -mr-1 rounded-full p-2 text-muted hover:bg-surface-alt hover:text-ink"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-4 py-3.5">{children}</div>
      </div>
    </motion.div>
  );
}

function QuizCard({ onDone, onClose, saveAnswers }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState({});
  const current = QUIZ_STEPS[step];

  const pick = (optionId) => {
    const next = { ...draft, [current.key]: optionId };
    setDraft(next);
    if (step < QUIZ_STEPS.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    const saved = saveAnswers(next);
    trackEvent(EVENT.SHOPPER_GUIDE, { kind: 'quiz_complete', ...saved });
    onDone(saved);
  };

  return (
    <Shell onClose={onClose} title={current.question}>
      <p className="mb-3 text-xs text-muted">
        Step {step + 1} of {QUIZ_STEPS.length} · picks a fit from today’s stock
      </p>
      <div className="grid gap-2">
        {current.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => pick(opt.id)}
            className="tap-target flex min-h-11 items-center justify-between rounded-2xl bg-[#F6F7F4] px-4 py-3 text-left text-sm font-semibold text-ink transition hover:bg-brand-50"
          >
            {opt.label}
            <ChevronRight className="h-4 w-4 text-muted" />
          </button>
        ))}
      </div>
    </Shell>
  );
}

function NudgeCard({
  title,
  body,
  scooter,
  primaryLabel,
  primaryHref,
  primaryOnClick,
  secondaryTo,
  secondaryLabel,
  onClose,
  icon: Icon = Sparkles,
}) {
  return (
    <Shell onClose={onClose} title={title}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink text-white">
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-relaxed text-body">{body}</p>
          {scooter ? (
            <p className="mt-2 text-xs font-semibold text-ink">
              <Bike className="mr-1 inline h-3.5 w-3.5" />
              {scooter.name}
              {getVerifiedStartingPrice(scooter) != null ? (
                <>{' · from '}{formatINR(getVerifiedStartingPrice(scooter))}</>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <Button
          href={primaryHref}
          target={primaryHref?.startsWith('http') ? '_blank' : undefined}
          rel={primaryHref?.startsWith('http') ? 'noopener noreferrer' : undefined}
          variant="whatsapp"
          icon={MessageCircle}
          fullWidth
          className="!rounded-2xl"
          onClick={primaryOnClick}
        >
          {primaryLabel}
        </Button>
        {secondaryTo ? (
          <Button to={secondaryTo} variant="dealerSecondary" fullWidth className="!rounded-2xl">
            {secondaryLabel}
          </Button>
        ) : null}
      </div>
    </Shell>
  );
}

/**
 * Behaviour-aware conversion assist for mobile public pages.
 * Quiet on desktop; respects dismissals and PDP sticky CTA space.
 */
export function SmartAssist() {
  const { site } = useSite();
  const { pathname } = useLocation();
  const { decision, saveAnswers } = useShopperIntelligence();
  const [open, setOpen] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState(null);
  const [delayReady, setDelayReady] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  const onPdp = /^\/scooters\/[^/]+/.test(pathname);
  const onFormRoute = /^\/(?:service|test-ride-berhampore)(?:\/|$)/.test(pathname);
  const action = decision?.action || ACTION.NONE;
  const assistVisible = delayReady
    && open
    && action !== ACTION.NONE
    && !footerVisible
    && !onFormRoute
    && (!onPdp || action === ACTION.QUIZ || action === ACTION.SUGGEST_MODEL);

  useEffect(() => {
    setOpen(false);
    setDelayReady(false);
    if (action === ACTION.NONE) return undefined;
    const wait = action === ACTION.QUIZ ? 2800 : 1800;
    const id = window.setTimeout(() => {
      setDelayReady(true);
      setOpen(true);
      trackEvent(EVENT.SHOPPER_GUIDE, { kind: 'nudge_shown', action, reason: decision.reason });
    }, wait);
    return () => window.clearTimeout(id);
  }, [action, decision?.reason, pathname]);

  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer || !('IntersectionObserver' in window)) return undefined;
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle('has-smart-assist', assistVisible);
    return () => document.documentElement.classList.remove('has-smart-assist');
  }, [assistVisible]);

  if (onFormRoute) return null;
  if (!assistVisible) return null;
  if (onPdp && (action === ACTION.NUDGE_WHATSAPP || action === ACTION.NUDGE_VISIT)) {
    // PDP already has sticky Call / WhatsApp — keep quiz / model suggest only.
    if (action !== ACTION.QUIZ && action !== ACTION.SUGGEST_MODEL) return null;
  }

  const close = (hours = 6) => {
    dismissAction(action, hours);
    setOpen(false);
    trackEvent(EVENT.SHOPPER_GUIDE, { kind: 'nudge_dismiss', action });
  };

  const scooter = decision.scooter;
  const waMessage = buildSmartWhatsappMessage({
    scooter,
    answers: quizAnswers || {},
    mood: decision.mood,
  });

  if (action === ACTION.QUIZ) {
    return (
      <AnimatePresence>
        <QuizCard
          saveAnswers={saveAnswers}
          onClose={() => close(12)}
          onDone={(saved) => {
            setQuizAnswers(saved);
            dismissAction(ACTION.QUIZ, 24);
            // Decision flips to SUGGEST_MODEL; effect re-opens the card.
            setOpen(false);
          }}
        />
      </AnimatePresence>
    );
  }

  if (action === ACTION.SUGGEST_MODEL && scooter) {
    return (
      <AnimatePresence>
        <NudgeCard
          icon={Sparkles}
          title="This looks like your fit"
          body="Based on your answers and today’s stock — open the model or message the showroom for a free test ride."
          scooter={scooter}
          primaryLabel="WhatsApp this pick"
          primaryHref={whatsappUrl(waMessage, site)}
          primaryOnClick={() => {
            trackEvent(EVENT.WHATSAPP_CLICK, { from: 'smart_assist_suggest', scooterId: scooter.id });
            trackEvent(EVENT.SHOPPER_GUIDE, { kind: 'suggest_whatsapp', scooterId: scooter.id });
            close(18);
          }}
          secondaryTo={`/scooters/${scooter.id}`}
          secondaryLabel="View model"
          onClose={() => close(10)}
        />
      </AnimatePresence>
    );
  }

  if (action === ACTION.NUDGE_WHATSAPP) {
    return (
      <AnimatePresence>
        <NudgeCard
          icon={MessageCircle}
          title="Looks like you’re close"
          body="Message the showroom for today’s price, battery options, and a free test ride at Chunakhali — no pressure."
          scooter={scooter}
          primaryLabel="Message on WhatsApp"
          primaryHref={whatsappUrl(waMessage, site)}
          primaryOnClick={() => {
            trackEvent(EVENT.WHATSAPP_CLICK, { from: 'smart_assist_potential', scooterId: scooter?.id });
            close(18);
          }}
          secondaryTo="/test-ride-berhampore"
          secondaryLabel="Book test ride"
          onClose={() => close(8)}
        />
      </AnimatePresence>
    );
  }

  if (action === ACTION.NUDGE_VISIT) {
    return (
      <AnimatePresence>
        <NudgeCard
          icon={MapPin}
          title="Visit the showroom today"
          body="Open all days 9 AM–8:30 PM at Chunakhali Bus Stand. Call or WhatsApp before you leave to confirm your preferred model and colour are available."
          scooter={scooter}
          primaryLabel="WhatsApp before you visit"
          primaryHref={whatsappUrl(
            `Hi Biswajit Power Hub, I'm coming to the Chunakhali showroom${scooter ? ` for the ${scooter.name}` : ''}. Please confirm stock.`,
            site,
          )}
          primaryOnClick={() => {
            trackEvent(EVENT.WHATSAPP_CLICK, { from: 'smart_assist_visit', scooterId: scooter?.id });
            close(18);
          }}
          secondaryTo="/contact"
          secondaryLabel="Get directions"
          onClose={() => close(8)}
        />
      </AnimatePresence>
    );
  }

  if (action === ACTION.NUDGE_HELP) {
    return (
      <AnimatePresence>
        <NudgeCard
          icon={HelpCircle}
          title="Stuck between options?"
          body="EMI and savings are clearer in person — ask us which battery pack fits your daily km."
          scooter={scooter}
          primaryLabel="Ask on WhatsApp"
          primaryHref={whatsappUrl(
            'Hi Biswajit Power Hub, I used your calculator and need help choosing the right battery pack.',
            site,
          )}
          primaryOnClick={() => {
            trackEvent(EVENT.WHATSAPP_CLICK, { from: 'smart_assist_help', scooterId: scooter?.id });
            close(12);
          }}
          secondaryTo="/compare"
          secondaryLabel="Compare models"
          onClose={() => close(8)}
        />
      </AnimatePresence>
    );
  }

  return null;
}

/** Compact desktop helper link (optional strip under nav on large screens). */
export function SmartAssistDesktopHint() {
  const { decision } = useShopperIntelligence();
  const { site } = useSite();
  const eligible = !!decision && decision.action !== ACTION.NONE &&
    (decision.potential >= 40 || decision.confused >= 40);
  const [footerVisible, setFooterVisible] = useState(true);

  useEffect(() => {
    if (!eligible || typeof IntersectionObserver !== 'function') return undefined;
    const footer = document.getElementById('site-footer');
    if (!footer) return undefined;

    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, [eligible]);

  if (!eligible || footerVisible) return null;

  const scooter = decision.scooter;
  const msg = buildSmartWhatsappMessage({ scooter, mood: decision.mood });

  return (
    <div className="pointer-events-none fixed bottom-6 left-6 z-40 hidden lg:block">
      <a
        href={whatsappUrl(msg, site)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'smart_assist_desktop' })}
        className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-soft ring-1 ring-white/10"
      >
        <MessageCircle className="h-4 w-4" />
        Need a quick recommendation?
      </a>
    </div>
  );
}
