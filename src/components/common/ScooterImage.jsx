import { useState } from 'react';
import { Bike } from 'lucide-react';
import { cn } from '@/lib/utils';
import { optimizedImageUrl, isSupabaseStorageUrl } from '@/lib/imageCdn';

/**
 * Renders a scooter image when a real URL is available; otherwise falls back
 * to a premium branded gradient placeholder keyed by the model's `hue`.
 * This guarantees a polished look even before real photography is uploaded.
 */
export function ScooterImage({
  src,
  alt,
  hue = 'blue',
  className,
  name,
  loading = 'lazy',
  fit = 'cover',
  width,
  height,
}) {
  // Fallback chain: optimized CDN variant -> original URL -> placeholder.
  const [failStage, setFailStage] = useState(0);
  const canOptimize = isSupabaseStorageUrl(src);
  const exhausted = failStage >= (canOptimize ? 2 : 1);
  const displayW = width || 800;
  const displayH = height || 600;
  const resolvedSrc =
    failStage === 0 && canOptimize
      ? optimizedImageUrl(src, displayW, 75, {
          height: displayH,
          resize: fit === 'cover' ? 'cover' : 'contain',
        })
      : src;
  const showImage = Boolean(src) && !exhausted;

  return (
    <div className={cn('relative isolate overflow-hidden', className)}>
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={alt}
          width={displayW}
          height={displayH}
          loading={loading}
          decoding="async"
          onError={() => setFailStage((s) => s + 1)}
          className={cn(
            'h-full w-full',
            fit === 'contain' ? 'object-contain object-center' : 'object-cover object-center',
          )}
        />
      ) : (
        <div
          data-model-hue={hue}
          className="flex h-full w-full flex-col items-center justify-center bg-[#edf0e8] p-6 text-[#45603a]"
          aria-label={alt}
          role="img"
        >
          <span className="relative mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#263426] text-[11px] font-bold tracking-[0.12em] text-[#b7e06a]">BPH</span>
          <Bike className="relative h-1/3 max-h-24 w-auto opacity-80" strokeWidth={1.4} />
          {name && (
            <span className="relative mt-3 text-center text-sm font-bold tracking-tight">
              {name}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
