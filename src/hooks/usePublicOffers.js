import { useEffect, useReducer } from 'react';
import { currentPublicOffers, millisUntilNextShowroomDay } from '@/lib/offerPresentation';

export function usePublicOffers(offers) {
  const [dayRevision, nextDay] = useReducer((day) => day + 1, 0);
  useEffect(() => {
    const update = () => {
      if (document.visibilityState === 'visible') nextDay();
    };
    const id = window.setTimeout(nextDay, millisUntilNextShowroomDay() + 20);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [dayRevision]);

  return currentPublicOffers(offers);
}
