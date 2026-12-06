import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, MessageCircle, Phone } from 'lucide-react';
import { EASE_OUT } from '@/lib/motion';
import { Link } from 'react-router-dom';
import { SITE, telUrl, whatsappUrl } from '@/config/site';
import { useSite } from '@/context/SiteSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { trackEvent, EVENT, getLocalEvents } from '@/lib/tracking';
import {
  buildSmartWhatsappMessage,
  classifyShopperMood,
  MOOD,
  recommendScooter,
  readQuizAnswers,
} from '@/lib/shopperIntelligence';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';

/**
 * Corner showroom dock — WhatsApp copy adapts when the shopper looks interested.
 */
export function MobileLocalCTA() {
  const { site } = useSite();
  const { t } = useLocale();
  const directions = site.maps?.link || SITE.maps?.link;
  const { data: scooters } = useAsync(() => getScooters(), []);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener('bph:tracking', bump);
    return () => window.removeEventListener('bph:tracking', bump);
  }, []);

  const smart = useMemo(() => {
    const events = getLocalEvents();
    const answers = readQuizAnswers();
    const mood = classifyShopperMood(events);
    const scooter = recommendScooter(scooters || [], answers, events);
    const hot = mood === MOOD.HOT || mood === MOOD.INTERESTED || mood === MOOD.COMPARING;
    return {
      hot,
      // tick refreshes after local tracking events in this tab
      version: tick,
      message: buildSmartWhatsappMessage({ scooter, answers, mood }),
      label: hot ? 'Ask price' : t('cta.whatsapp'),
    };
  }, [scooters, t, tick]);

  return (
    <>
      <motion.a
        href={directions}
        className="fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 rounded-l-2xl bg-ink px-2 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-white [writing-mode:vertical-rl] lg:inline-flex"
        initial={{ x: 20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.55, ease: EASE_OUT }}
        onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: 'side_visit_tab' })}
      >
        {t('dock.visit')}
      </motion.a>
      <motion.div
        className="fixed bottom-3 right-3 z-40 flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-1.5 shadow-soft ring-1 ring-black/5 sm:bottom-5 sm:right-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.35, ease: EASE_OUT }}
        role="navigation"
        aria-label="Call or WhatsApp the showroom"
      >
        <Link
          to="/contact"
          className="grid h-11 w-11 place-items-center rounded-full bg-[#F3F4F1] text-ink"
          aria-label={t('nav.showroom')}
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
        <Link to="/contact" className="hidden pr-1 sm:block">
          <span className="block text-sm font-semibold leading-tight text-ink">{t('nav.showroom')}</span>
          <span className="block text-[11px] text-muted">
            {smart.hot ? 'Free test ride' : t('dock.find')}
          </span>
        </Link>
        <a
          href={telUrl(undefined, site)}
          aria-label={t('cta.call')}
          onClick={() => trackEvent(EVENT.CALL_CLICK, { from: 'showroom_dock' })}
          className="grid h-11 w-11 place-items-center rounded-full bg-brand-500 text-white"
        >
          <Phone className="h-4 w-4" />
        </a>
        <a
          href={whatsappUrl(smart.message, site)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={smart.label}
          title={smart.label}
          onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'showroom_dock', smart: smart.hot })}
          className="relative grid h-12 w-12 place-items-center rounded-full bg-[#0d8043] text-white"
        >
          <MessageCircle className="h-5 w-5" />
          {smart.hot ? (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-brand-500 ring-2 ring-white" />
          ) : null}
        </a>
      </motion.div>
    </>
  );
}
