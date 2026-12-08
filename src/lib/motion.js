/** Shared, optional entrance for the public site. Content remains fully opaque. */
export const EASE_OUT = [0.21, 0.65, 0.36, 1];

export function canObserveViewport() {
  return typeof window !== 'undefined' && typeof window.IntersectionObserver === 'function';
}

export function riseProps(delay = 0) {
  const reduceMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!canObserveViewport() || reduceMotion) return { initial: false };

  return {
    initial: { y: 8 },
    whileInView: { y: 0 },
    viewport: { once: true, margin: '0px 0px 160px 0px' },
    transition: { duration: 0.36, delay, ease: EASE_OUT },
  };
}
