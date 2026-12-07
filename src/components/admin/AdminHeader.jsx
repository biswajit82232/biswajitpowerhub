export function AdminHeader({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#e7e4dc] bg-white/80 p-4 shadow-[0_8px_24px_rgba(25,28,26,0.035)] sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:rounded-[1.35rem] sm:px-6 sm:py-5">
      <div className="min-w-0">
        <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#77806f] sm:text-[10px]">Power Hub · Control room</p>
        <h1 className="font-display text-xl font-semibold leading-tight tracking-[-0.04em] text-[#1d2420] sm:text-2xl lg:text-[1.8rem]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#747974] sm:mt-1.5 sm:text-sm">{subtitle}</p>}
      </div>
      {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
    </div>
  );
}
