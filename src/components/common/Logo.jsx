import { Link } from 'react-router-dom';
import { useSite } from '@/context/SiteSettingsContext';
import { cn } from '@/lib/utils';

const LOGO_WEBP = '/logo.webp';
const LOGO_PNG = '/logo.png';
const LOGO_FALLBACK = '/logo-192.png';

/**
 * Brand mark: BPH scooter logo + full name + optional tagline.
 * The mark is a self-contained black square with white artwork.
 */
export function Logo({ to = '/', className, compact = false, light = false, markOnly = false }) {
  const { site } = useSite();
  return (
    <Link
      to={to}
      className={cn('group flex min-w-0 items-center gap-2.5', className)}
      aria-label={site.name}
    >
      <picture>
        <source type="image/webp" srcSet={LOGO_WEBP} />
        <img
          src={LOGO_PNG}
          alt=""
          width={240}
          height={240}
          loading="eager"
          decoding="async"
          onError={(e) => {
            if (e.currentTarget.src.includes(LOGO_FALLBACK)) return;
            e.currentTarget.parentElement?.querySelector('source')?.removeAttribute('srcset');
            e.currentTarget.src = LOGO_FALLBACK;
          }}
          className={cn(
            'shrink-0 rounded-xl object-contain shadow-sm transition-transform duration-300 group-hover:scale-105',
            compact ? 'h-9 w-9 sm:h-10 sm:w-10' : 'h-10 w-10 sm:h-11 sm:w-11',
            light ? 'ring-1 ring-white/20' : 'ring-1 ring-black/10',
          )}
        />
      </picture>
      {!markOnly && (
        <span className="flex min-w-0 flex-col leading-none">
          <span
            className={cn(
              'font-display text-[0.95rem] font-normal tracking-tight sm:text-base',
              light ? 'text-white' : 'text-heading',
            )}
          >
            BISWAJIT{' '}
            <span className={light ? 'text-go' : 'text-[#3F6B12]'}>POWER HUB</span>
          </span>
          {!compact && (
            <span
              className={cn(
                'mt-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em]',
                light ? 'text-white/70' : 'text-muted',
              )}
            >
              {site.tagline}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}

/** Compact square mark for tight chrome (nav pills, admin header). */
export function LogoMark({ className, size = 36 }) {
  return (
    <picture>
      <source type="image/webp" srcSet={LOGO_WEBP} />
      <img
        src={LOGO_PNG}
        alt=""
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        onError={(e) => {
          if (e.currentTarget.src.includes(LOGO_FALLBACK)) return;
          e.currentTarget.parentElement?.querySelector('source')?.removeAttribute('srcset');
          e.currentTarget.src = LOGO_FALLBACK;
        }}
        className={cn('rounded-xl object-contain shadow-sm ring-1 ring-black/10', className)}
        style={{ width: size, height: size }}
      />
    </picture>
  );
}
