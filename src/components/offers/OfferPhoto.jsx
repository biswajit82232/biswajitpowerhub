import { useEffect, useState } from 'react';
import { optimizedImageUrl, isSupabaseStorageUrl } from '@/lib/imageCdn';
import { cn } from '@/lib/utils';

/** Preserve owner uploaded image proportions and fall back cleanly if a CDN variant fails. */
export function OfferPhoto({ url, Icon, className, iconClassName, photoClassName, placeholderClassName, label = 'Offer image' }) {
  const [source, setSource] = useState('optimized');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSource('optimized');
    setFailed(false);
  }, [url]);

  const optimized = url && isSupabaseStorageUrl(url)
    ? optimizedImageUrl(url, 640, 78)
    : url;
  const src = source === 'original' ? url : optimized;

  if (!url || failed) {
    return (
      <span
        className={cn('flex shrink-0 items-center justify-center rounded-xl bg-[#f2f3ed] text-[#4c633f]', className, placeholderClassName || 'h-12 w-12')}
        role={url ? 'img' : undefined}
        aria-label={url ? `${label} unavailable` : undefined}
        aria-hidden={url ? undefined : true}
      >
        {Icon ? <Icon className={cn('h-6 w-6', iconClassName)} aria-hidden="true" /> : null}
      </span>
    );
  }

  return (
    <span className={cn('offer-auto-photo block w-fit max-w-full shrink-0 overflow-hidden rounded-xl bg-[#f6f6f2]', className)}>
      <img
        src={src}
        alt={label}
        width="640"
        height="640"
        className={cn('block h-auto w-auto object-contain', photoClassName || 'max-h-12 max-w-12')}
        loading="lazy"
        decoding="async"
        onError={() => {
          if (source === 'optimized' && optimized !== url) setSource('original');
          else setFailed(true);
        }}
      />
    </span>
  );
}
