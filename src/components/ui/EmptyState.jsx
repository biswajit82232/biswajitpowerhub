import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#ddd9d0] bg-white/75 px-5 py-10 text-center shadow-[0_10px_30px_rgba(25,28,26,0.035)] sm:px-8 sm:py-14',
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff5e5] text-[#6c8e35] sm:h-14 sm:w-14">
        <Icon className="h-7 w-7" strokeWidth={1.8} />
      </div>
      <h3 className="text-base font-bold text-heading">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
