import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck, MapPin, MessageCircle } from 'lucide-react';
import { EASE_OUT } from '@/lib/motion';
import { Link, useLocation } from 'react-router-dom';
import { SITE, whatsappUrl } from '@/config/site';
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
import { askPriceMessage } from '@/lib/whatsappLinks';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';

/**
 * Corner showroom dock — WhatsApp copy adapts when the shopper looks interested.
 */
export function MobileLocalCTA() {
  const { pathname } = useLocation();
  const { site } = useSite();
  const { t, locale } = useLocale();
  const directions = site.maps?.link || SITE.maps?.link;
  const { data: scooters } = useAsync(() => getScooters(), []);
  const [tick, setTick] = useState(0);
  const [formFocused, setFormFocused] = useState(false);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener('bph:tracking', bump);
    return () => window.removeEventListener('bph:tracking', bump);
  }, []);

  useEffect(() => {
    const onFocusIn = (event) => setFormFocused(Boolean(event.target?.matches?.('input, select, textarea, [contenteditable="true"]')));
    const onFocusOut = () => window.requestAnimationFrame(() => {
      setFormFocused(Boolean(document.activeElement?.matches?.('input, select, textarea, [contenteditable="true"]')));
    });
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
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
      message: hot
        ? askPriceMessage({ scooterName: scooter?.name, locale })
        : buildSmartWhatsappMessage({ scooter, answers, mood }),
      label: hot ? t('off.askPrice') : t('cta.whatsapp'),
    };
  }, [scooters, locale, t, tick]);

  if (
    formFocused ||
    pathname === '/contact' ||
    /^\/(?:service|test-ride-berhampore)(?:\/|$)/.test(pathname)
  ) return null;

  return (
    <motion.nav
      className="mobile-action-dock"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: 0.2, ease: EASE_OUT }}
      aria-label={t('nav.showroom')}
    >
      <Link to="/test-ride-berhampore" className="mobile-action mobile-action-primary">
        <CalendarCheck size={17} aria-hidden="true" /> <span>{t('cta.bookRide')}</span>
      </Link>
      <a
        href={whatsappUrl(smart.message, site)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={smart.label}
        onClick={() => trackEvent(EVENT.WHATSAPP_CLICK, { from: 'showroom_dock', smart: smart.hot })}
        className="mobile-action"
      >
        <MessageCircle size={17} aria-hidden="true" /> <span>{smart.label}</span>
      </a>
      <a
        href={directions}
        onClick={() => trackEvent(EVENT.DIRECTIONS_CLICK, { from: 'showroom_dock' })}
        className="mobile-action"
      >
        <MapPin size={17} aria-hidden="true" /> <span>{t('home.getDirection')}</span>
      </a>
    </motion.nav>
  );
}
