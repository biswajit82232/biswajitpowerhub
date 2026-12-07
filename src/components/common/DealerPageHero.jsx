import { motion } from 'framer-motion';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { cn } from '@/lib/utils';
import { riseProps } from '@/lib/motion';

/**
 * Editorial page header shared across the public showroom site.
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
    <section className={cn('relative isolate overflow-hidden border-b border-[#e5e1d9] bg-[#f4f2ed]', className)}>
      <div className="pointer-events-none absolute -right-24 -top-28 -z-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(190,222,132,0.24),transparent_70%)]" aria-hidden />
      <div className="container-px pb-8 pt-6 sm:pb-12 sm:pt-9">
        {breadcrumbs?.length ? (
          <Breadcrumbs items={breadcrumbs} />
        ) : null}
        {eyebrow ? (
          <p
            className={cn(
              'text-[10px] font-bold uppercase tracking-[0.2em] text-[#6c8e35] sm:text-[11px]',
              breadcrumbs?.length ? 'mt-6' : '',
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <motion.h1
          className={cn(
            'max-w-4xl font-display text-[2.15rem] font-semibold leading-[0.98] tracking-[-0.045em] text-[#171d1a] sm:text-5xl lg:text-6xl',
            eyebrow || breadcrumbs?.length ? 'mt-3' : '',
          )}
          {...riseProps(0.04)}
        >
          {title}
        </motion.h1>
        {subtitle ? (
          <motion.p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#626761] sm:mt-4 sm:text-base" {...riseProps(0.08)}>
            {subtitle}
          </motion.p>
        ) : null}
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
    </section>
  );
}
