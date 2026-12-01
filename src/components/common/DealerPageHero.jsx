import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { cn } from '@/lib/utils';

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
    <section className={cn('bg-ink text-white', className)}>
      <div className="container-px py-12 sm:py-16">
        {breadcrumbs?.length ? (
          <Breadcrumbs items={breadcrumbs} className="text-white/60 [&_a]:hover:text-white" />
        ) : null}
        {eyebrow ? (
          <p
            className={cn(
              'text-xs font-medium uppercase tracking-[0.22em] text-gold',
              breadcrumbs?.length ? 'mt-4' : '',
            )}
          >
            {eyebrow}
          </p>
        ) : null}
        <h1
          className={cn(
            'font-display text-3xl font-medium tracking-tight text-white sm:text-5xl',
            eyebrow || breadcrumbs?.length ? 'mt-2' : '',
          )}
        >
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/70">{subtitle}</p>
        ) : null}
        {children}
      </div>
    </section>
  );
}
