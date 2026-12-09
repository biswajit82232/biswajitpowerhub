import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { AccessoryImage } from '@/components/common/AccessoryImage';
import { formatINR } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';

export function AccessoryCard({ accessory }) {
  const { t } = useLocale();

  return (
    <Link
      to={`/accessories/${accessory.id}`}
      className="group grid min-h-16 grid-cols-[3rem_minmax(0,1fr)_1rem] items-center gap-x-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 sm:grid-cols-[3.5rem_minmax(0,1fr)_minmax(7rem,auto)_1rem] sm:gap-x-4 sm:px-3"
    >
      <div className="row-span-2 self-center sm:row-span-1" aria-hidden="true">
        <AccessoryImage
          key={accessory.images?.[0]}
          src={accessory.images?.[0]}
          alt=""
          hue={accessory.hue}
          width={128}
          height={128}
          naturalFrame
          className={`w-full rounded-lg bg-surface-alt [&>div]:p-2${accessory.images?.[0] ? '' : ' aspect-square'}`}
        />
      </div>
      <div className="min-w-0 break-words [overflow-wrap:anywhere]">
        <h2 className="text-sm font-semibold leading-snug tracking-tight text-heading sm:text-base">
          {accessory.name}
        </h2>
        <p className="mt-0.5 text-xs leading-snug text-body">
          {accessory.category}
          {accessory.compatibility && <span> · {accessory.compatibility}</span>}
        </p>
      </div>
      <div className="col-start-2 row-start-2 mt-1 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs leading-snug [overflow-wrap:anywhere] sm:col-start-3 sm:row-start-1 sm:mt-0 sm:flex-col sm:items-end sm:text-right">
        <span className="font-semibold tabular-nums text-heading sm:text-sm">
          {formatINR(accessory.price)}
        </span>
        <span className="text-body">{t(`stock.${accessory.stock}`)}</span>
      </div>
      <ChevronRight
        aria-hidden="true"
        className="col-start-3 row-span-2 row-start-1 size-4 text-heading sm:col-start-4 sm:row-span-1"
      />
    </Link>
  );
}
