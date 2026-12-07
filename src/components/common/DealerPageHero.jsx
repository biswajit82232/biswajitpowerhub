import { motion } from 'framer-motion';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { cn } from '@/lib/utils';
import { riseProps } from '@/lib/motion';

/**
 * Showroom page header — white, large type, thin rule.
 * Same rhythm on every public page (Hero / Suzuki dealer style).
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
    <section className={cn('border-b border-[#e7e9e2] bg-[#fffefb]', className)}>
      <div className="container-px pb-10 pt-8 sm:pb-14 sm:pt-12">
        {breadcrumbs?.length ? (
          <Breadcrumbs items={breadcrumbs} />
        ) : null}
        {eyebrow ? (
          <p
            className={cn(
              'text-[11px] font-semibold uppercase tracking-[0.22em] text-[#3F6B12]',
              breadcrumbs?.length ? 'mt-6' : '',
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <motion.h1
          className={cn(
            'max-w-4xl font-display text-4xl font-normal leading-[1.05] tracking-tight text-ink sm:text-6xl',
            eyebrow || breadcrumbs?.length ? 'mt-3' : '',
          )}
          {...riseProps(0.04)}
        >
          {title}
        </motion.h1>
        {subtitle ? (
          <motion.p className="mt-4 max-w-2xl text-base leading-relaxed text-body sm:text-lg" {...riseProps(0.08)}>
            {subtitle}
          </motion.p>
        ) : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </section>
  );
}
