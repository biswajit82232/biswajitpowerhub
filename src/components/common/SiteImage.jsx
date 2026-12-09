import { imageLoadStage } from '@/lib/imageLoadStage';
import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { optimizedImageUrl, isSupabaseStorageUrl } from '@/lib/imageCdn';

/**
 * Showroom/model image with gray "Upload Photo" placeholder when src is missing/broken.
 */
export function SiteImage({
  src,
  alt,
  width = 800,
  height = 600,
  loading = 'lazy',
  fetchPriority,
  className,
  imgClassName,
  placeholderLabel = 'Photo coming soon',
  /** When false, serve the original Storage URL (no CDN resize/compress). */
  optimize = true,
  quality = 75,
  sizes,
  /** Optional responsive widths for CDN srcset (e.g. [640, 960, 1280]). */
  srcSetWidths,
  preferredSrcWidth,
  /** Let the caller supply the frame dimensions without an inline aspect-ratio. */
  preserveRatio = false,
  /** Let full-size editorial photos set their own frame height. */
  naturalFrame = false,
}) {
  // Fallback chain: optimized CDN variant -> original URL -> placeholder.
  const [failure, setFailure] = useState(null);
  const failStage = imageLoadStage(failure, src);
  const canOptimize = optimize && isSupabaseStorageUrl(src);
  const exhausted = failStage >= (canOptimize ? 2 : 1);

  let resolvedSrc = src;
  let resolvedSrcSet;
  if (failStage === 0 && canOptimize) {
    const w = Math.min(preferredSrcWidth || width || 800, 1280);
    resolvedSrc = optimizedImageUrl(src, w, quality);
    if (Array.isArray(srcSetWidths) && srcSetWidths.length > 1 && width > 0 && height > 0) {
      resolvedSrcSet = srcSetWidths
        .map((sw) => `${optimizedImageUrl(src, sw, quality)} ${sw}w`)
        .join(', ');
    }
  }

  const show = Boolean(src) && !exhausted;
  const fill = /\babsolute\b/.test(className || '');

  return (
    <div
      className={cn('relative isolate overflow-hidden', fill ? 'bg-transparent' : 'bg-brand-50', className)}
      style={fill || preserveRatio || (naturalFrame && show) || !(width && height) ? undefined : { aspectRatio: `${width} / ${height}` }}
    >
      {show ? (
        <img
          src={resolvedSrc}
          srcSet={resolvedSrcSet}
          alt={alt}
          width={width}
          height={height}
          sizes={resolvedSrcSet ? sizes : undefined}
          loading={loading}
          decoding="async"
          fetchPriority={fetchPriority}
          onError={() => setFailure((previous) => ({ src, stage: imageLoadStage(previous, src) + 1 }))}
          className={cn('block w-full max-w-full object-contain object-center', naturalFrame ? 'h-auto' : 'h-full', imgClassName)}
        />
      ) : (
        <div
          className={cn('flex h-full min-h-[140px] w-full flex-col items-center justify-center gap-2 p-6 text-center', fill ? 'bg-[#263426]' : 'bg-[#edf0e8]')}
          role="img"
          aria-label={alt || placeholderLabel}
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[#263426] text-[10px] font-bold tracking-[0.1em] text-[#b7e06a]">BPH</span>
          <ImageIcon className={cn('h-5 w-5', fill ? 'text-white/55' : 'text-[#527a3a]')} strokeWidth={1.5} />
          <span className={cn('text-sm font-semibold', fill ? 'text-white/80' : 'text-[#465141]')}>{placeholderLabel}</span>
          {alt ? <span className="sr-only">{alt}</span> : null}
        </div>
      )}
    </div>
  );
}
