import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAsync } from '@/hooks/useAsync';
import { getScooters } from '@/features/scooters/scooterService';
import { getLocalEvents } from '@/lib/tracking';
import {
  decideShopperAction,
  readQuizAnswers,
  writeQuizAnswers,
} from '@/lib/shopperIntelligence';

/**
 * Live shopper decision for the public site assist UI.
 * Recomputes when tracking fires or the route changes.
 */
export function useShopperIntelligence() {
  const { pathname } = useLocation();
  const { data: scooters } = useAsync(() => getScooters(), []);
  const [tick, setTick] = useState(0);
  const [answers, setAnswers] = useState(() => readQuizAnswers());

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener('bph:tracking', bump);
    window.addEventListener('storage', bump);
    const id = window.setInterval(bump, 12000);
    return () => {
      window.removeEventListener('bph:tracking', bump);
      window.removeEventListener('storage', bump);
      window.clearInterval(id);
    };
  }, []);

  const decision = useMemo(() => {
    const events = getLocalEvents();
    return decideShopperAction({
      events,
      scooters: scooters || [],
      pathname,
      answers,
      // tick forces refresh when tracking events fire in this tab
      now: Date.now() + tick,
    });
  }, [scooters, pathname, tick, answers]);

  const saveAnswers = useCallback((next) => {
    const merged = { ...readQuizAnswers(), ...next };
    writeQuizAnswers(merged);
    setAnswers(merged);
    setTick((n) => n + 1);
    return merged;
  }, []);

  return {
    decision,
    answers,
    saveAnswers,
    scooters: scooters || [],
  };
}
