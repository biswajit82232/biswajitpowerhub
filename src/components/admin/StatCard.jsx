import { AnimatedCounter } from '@/components/common/AnimatedCounter';
import { cn } from '@/lib/utils';

const TONES = {
  brand: 'bg-brand-50 text-brand-600',
  accent: 'bg-accent-50 text-accent-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-500',
  slate: 'bg-slate-100 text-slate-600',
};

export function StatCard({ icon: Icon, label, value, prefix = '', suffix = '', tone = 'brand', hint }) {
  return (
    <div className="rounded-2xl border border-[#e7e4dc] bg-white shadow-[0_8px_24px_rgba(25,28,26,0.045)] transition duration-200 hover:shadow-[0_14px_32px_rgba(25,28,26,0.085)]">
      {/* Mobile: horizontal compact row */}
      <div className="flex items-center gap-2.5 p-3 sm:hidden">
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', TONES[tone])}>
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</p>
          <p className="font-display text-lg font-normal tracking-tight leading-tight text-heading">
            <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
          </p>
        </div>
      </div>

      {/* sm+: original tall card */}
      <div className="hidden p-5 sm:block">
        <div className="flex items-center justify-between">
          <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', TONES[tone])}>
            <Icon className="h-5 w-5" strokeWidth={2.2} />
          </span>
        </div>
        <p className="mt-4 font-display text-3xl font-normal tracking-tight text-heading">
          <AnimatedCounter value={value} prefix={prefix} suffix={suffix} />
        </p>
        <p className="mt-1 text-sm font-medium text-muted">{label}</p>
        {hint && <p className="mt-1 text-xs text-muted/80">{hint}</p>}
      </div>
    </div>
  );
}
