import { Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

/**
 * Shared search + optional filter-chip row for admin list pages.
 * Matches Dashboard density: h-10 search, horizontal-scroll chips on mobile.
 */
export function AdminFilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search name or phone…',
  searchLabel = 'Search',
  trailing,
  children,
  className,
}) {
  return (
    <div className={cn('mb-3 space-y-2 sm:mb-4', className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            strokeWidth={2.2}
          />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 pl-9 text-sm"
            aria-label={searchLabel}
          />
        </div>
        {trailing}
      </div>
      {children != null && children !== false && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar sm:flex-wrap">
          {children}
        </div>
      )}
    </div>
  );
}

/** Compact filter / toggle chip used in AdminFilterBar rows. */
export function AdminFilterChip({ active, onClick, children, count, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition',
        active
          ? 'bg-[#24352a] text-white shadow-sm'
          : 'bg-white text-body ring-1 ring-line hover:bg-[#f1f6e9] hover:text-[#516d2c]',
        className,
      )}
    >
      {children}
      {count != null && count > 0 && (
        <span
          className={cn(
            'min-w-[1.1rem] rounded-full px-1 text-center text-[0.65rem] font-bold leading-4',
            active ? 'bg-white/20 text-white' : 'bg-red-500 text-white',
          )}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
}
