import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const KEY = 'bph-boot';

/**
 * One short opening frame per tab, then the page fades in.
 * Skipped when the visitor prefers reduced motion.
 */
export function BootIntro() {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (reduce) return undefined;
    try {
      if (sessionStorage.getItem(KEY) === '1') return undefined;
    } catch {
      return undefined;
    }
    setOn(true);
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(KEY, '1');
      } catch {
        /* private mode */
      }
      setOn(false);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [reduce]);

  return (
    <AnimatePresence>
      {on ? (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-[#071018]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.21, 0.65, 0.36, 1] }}
          aria-hidden
        >
          <motion.div
            className="flex flex-col items-center gap-4"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.21, 0.65, 0.36, 1] }}
          >
            <img
              src="/logo.png"
              alt=""
              width={112}
              height={112}
              className="h-24 w-24 rounded-2xl object-cover shadow-soft ring-1 ring-white/15 sm:h-28 sm:w-28"
            />
            <p className="font-display text-2xl font-normal tracking-tight text-white sm:text-4xl">
              Biswajit <span className="text-go">Power Hub</span>
            </p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
