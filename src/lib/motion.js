/** Shared entrance used across the public site. */
export const EASE_OUT = [0.21, 0.65, 0.36, 1];

export function riseProps(delay = 0) {
  return {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px 160px 0px' },
    transition: { duration: 0.6, delay, ease: EASE_OUT },
  };
}
