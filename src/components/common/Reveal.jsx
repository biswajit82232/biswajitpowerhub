import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { canObserveViewport } from '@/lib/motion';

/**
 * Subtle scroll entrance. Text remains readable before observation or animation.
 * Unsupported and reduced-motion environments render in the final position.
 */
export function Reveal({ children, delay = 0, y = 12, className, as = 'div', once = true, amount = 0.05 }) {
  const MotionTag = motion[as] || motion.div;
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const inView = useInView(ref, { once, amount, margin: '80px 0px' });
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), 900);
    return () => window.clearTimeout(t);
  }, []);

  const observe = canObserveViewport() && !reduceMotion;
  const visible = !observe || inView || timedOut;

  return (
    <MotionTag
      ref={observe ? ref : null}
      className={className}
      initial={false}
      animate={{ y: visible ? 0 : Math.min(y, 10) }}
      transition={{ duration: observe ? 0.36 : 0, delay: observe && visible ? delay : 0, ease: [0.21, 0.65, 0.36, 1] }}
    >
      {children}
    </MotionTag>
  );
}

/**
 * Staggered container: children move up in sequence.
 * Use with <RevealItem> for each child.
 */
export function RevealGroup({ children, className, stagger = 0.08, once = true, amount = 0.05 }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once, amount, margin: '80px 0px' });
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), 900);
    return () => window.clearTimeout(t);
  }, []);

  const observe = canObserveViewport() && !reduceMotion;
  const visible = !observe || inView || timedOut;

  return (
    <motion.div
      ref={observe ? ref : null}
      className={className}
      initial={observe ? 'hidden' : false}
      animate={visible ? 'show' : 'hidden'}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: observe ? stagger : 0 } },
      }}
    >
      {children}
    </motion.div>
  );
}

export const revealItemVariants = {
  hidden: { y: 8 },
  show: { y: 0, transition: { duration: 0.36, ease: [0.21, 0.65, 0.36, 1] } },
};

export function RevealItem({ children, className, as = 'div' }) {
  const MotionTag = motion[as] || motion.div;
  const reduceMotion = useReducedMotion();
  return (
    <MotionTag
      className={className}
      variants={
        reduceMotion || !canObserveViewport()
          ? { hidden: { y: 0 }, show: { y: 0 } }
          : revealItemVariants
      }
    >
      {children}
    </MotionTag>
  );
}
