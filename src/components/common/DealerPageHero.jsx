import { motion } from 'framer-motion';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { cn } from '@/lib/utils';
import { riseProps } from '@/lib/motion';

/**
 * Consistent dealer-style page header for public routes.
 */
export function DealerPageHero({
  eyebrow,
  title,
  subtitle,
  breadcrumbs,
  children,
  className,
}) {
  return (
    <section className={cn('-mt-[var(--header-offset)] px-2 pt-2 text-white sm:px-3', className)}>
      <div className="container-px rounded-[28px] bg-[#121417] pb-8 pt-16 sm:py-20 lg:py-24">
        {breadcrumbs?.length ? (
          <Breadcrumbs items={breadcrumbs} className="text-white/60 [&_a]:text-white/70 [&_a:hover]:text-white" />
        ) : null}
        {eyebrow ? (
          <p
            className={cn(
              'text-xs font-medium uppercase tracking-[0.22em] text-go',
              breadcrumbs?.length ? 'mt-4' : '',
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <motion.h1
          className={cn(
            'font-display text-3xl font-normal tracking-tight text-white sm:text-6xl',
            eyebrow || breadcrumbs?.length ? 'mt-3' : '',
          )}
          {...riseProps(0.05)}
        >
          {title}
        </motion.h1>
        {subtitle ? (
          <motion.p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70" {...riseProps(0.12)}>
            {subtitle}
          </motion.p>
        ) : null}
        {children}
      </div>
    </section>
  );
}
