import { Reveal } from './Reveal';
import { cn } from '@/lib/utils';

/** Eyebrow + title + subtitle header block, center or left aligned. */
export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className }) {
  const centered = align === 'center';
  return (
    <Reveal className={cn(centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl', className)}>
      {eyebrow && (
        <p className="mb-2.5 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-[#6c8e35] sm:text-[0.7rem]">
          {eyebrow}
        </p>
      )}
      <h2 className="dealer-section-title">{title}</h2>
      {subtitle && (
        <p className="mt-3 text-sm leading-relaxed text-muted sm:mt-3.5 sm:text-base">{subtitle}</p>
      )}
    </Reveal>
  );
}

/** Vertical-rhythm section wrapper with optional alternate background. */
export function Section({ children, className, alt = false, id, tight = false }) {
  return (
    <section
      id={id}
      className={cn(
        tight ? 'py-8 sm:py-12' : 'py-12 sm:py-16',
        alt && 'bg-section-alt',
        className
      )}
    >
      <div className="container-px">{children}</div>
    </section>
  );
}
