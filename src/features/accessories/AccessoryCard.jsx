import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { AccessoryImage } from '@/components/common/AccessoryImage';
import Button from '@/components/ui/Button';
import { formatINR } from '@/lib/utils';
import { useLocale } from '@/context/LocaleContext';

export function AccessoryCard({ accessory, index = 0 }) {
  const { t } = useLocale();

  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-[28px] bg-[#F6F7F4] text-center ring-1 ring-black/5"
      style={{ animationDelay: `${Math.min(index * 30, 150)}ms` }}
    >
      <Link to={`/accessories/${accessory.id}`} className="relative block bg-white p-3">
        <AccessoryImage
          src={accessory.images?.[0]}
          alt={accessory.name}
          hue={accessory.hue}
          name={accessory.name}
          width={600}
          height={450}
          className="aspect-[4/3] w-full bg-surface-alt"
          fit="cover"
        />
        <span className="absolute left-3 top-3 rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-medium tracking-tight text-white">
          {accessory.category}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium tracking-tight text-ink ring-1 ring-black/10">
          {t(`stock.${accessory.stock}`)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col px-3 pb-4 pt-2">
        <h3 className="font-display text-base font-normal tracking-tight text-ink sm:text-lg">
          {accessory.name}
        </h3>
        {accessory.compatibility && (
          <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-muted">
            <Wrench className="h-3.5 w-3.5 shrink-0" />
            {accessory.compatibility}
          </p>
        )}
        <p className="mt-3 font-display text-xl font-normal tracking-tight text-ink">
          {formatINR(accessory.price)}
        </p>
        <div className="mt-auto pt-3">
          <Button to={`/accessories/${accessory.id}`} variant="dealerPrimary" size="sm" fullWidth>
            {t('card.viewMore')}
          </Button>
        </div>
      </div>
    </article>
  );
}
