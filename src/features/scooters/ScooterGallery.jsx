import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { ScooterImage } from '@/components/common/ScooterImage';
import { useLocale } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

const arrowClass = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sky-200 bg-white text-[#195966] motion-safe:transition-colors hover:border-teal-700 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#195966]';

function GalleryPanel({ scooter }) {
  const { locale } = useLocale();
  const bn = locale === 'bn';
  const photos = [...new Set((scooter.images || []).filter((src) => typeof src === 'string' && src.trim()))];
  const [selected, setSelected] = useState(null);
  const strip = useRef(null);
  const active = Math.max(0, photos.indexOf(selected));
  const hasMultiple = photos.length > 1;
  const current = photos[active];
  const numbers = new Intl.NumberFormat(bn ? 'bn-IN' : 'en-IN', { useGrouping: false });
  const number = (index) => numbers.format(index);
  const position = bn
    ? `${number(photos.length)}টির মধ্যে ${number(active + 1)} নম্বর ছবি`
    : `Photo ${number(active + 1)} of ${number(photos.length)}`;
  const labelFor = (index) => bn
    ? `${scooter.name}: ${number(index + 1)} নম্বর ছবি`
    : `${scooter.name}, photo ${number(index + 1)}`;

  function choose(index, focusThumb = false) {
    const photo = photos[index];
    if (!photo) return;
    setSelected(photo);

    const viewport = strip.current;
    const thumb = viewport?.children[index];
    if (!thumb) return;
    if (focusThumb) thumb.focus({ preventScroll: true });
    const thumbBox = thumb.getBoundingClientRect();
    const visible = viewport.getBoundingClientRect();
    if (thumbBox.left < visible.left) viewport.scrollLeft -= visible.left - thumbBox.left;
    if (thumbBox.right > visible.right) viewport.scrollLeft += thumbBox.right - visible.right;
  }

  function advance(step, from = active, focusThumb = false) {
    choose((from + step + photos.length) % photos.length, focusThumb);
  }

  function handleThumbKey(event, index) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      advance(event.key === 'ArrowLeft' ? -1 : 1, index, true);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      choose(event.key === 'Home' ? 0 : photos.length - 1, true);
    }
  }

  return (
    <section className="min-w-0" aria-label={bn ? 'স্কুটারের ছবি' : 'Scooter photos'}>
      <div className="overflow-hidden rounded-[1.4rem] border border-sky-100 bg-gradient-to-br from-[#f7fcff] via-white to-[#e9f7f6] sm:rounded-[1.75rem]">
        <ScooterImage
          key={current || 'no-upload'}
          src={current}
          alt={hasMultiple ? labelFor(active) : scooter.name}
          hue={scooter.hue}
          name={scooter.name}
          loading="eager"
          width={900}
          height={720}

          naturalFrame
          className={`w-full${current ? '' : ' aspect-[3/2] sm:aspect-[4/3]'}`}
        />
        {!current && (
          <p className="border-t border-sky-100 bg-white/85 px-4 py-2.5 text-center text-xs leading-relaxed text-muted">
            {bn
              ? `শোরুমের ছবি শীঘ্রই আসছে। ${scooter.name} দেখতে চুনাখালির শোরুমে আসুন।`
              : `Showroom photos coming soon. Visit Chunakhali to see the ${scooter.name} in person.`}
          </p>
        )}
      </div>

      {hasMultiple && (
        <div className="mt-2.5 sm:mt-3">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
            <button type="button" className={arrowClass} onClick={() => advance(-1)} aria-label={bn ? 'আগের ছবি' : 'Previous photo'}>
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div
              ref={strip}
              role="group"
              aria-label={bn ? 'ছবি বেছে নিন' : 'Choose a photo'}
              className="no-scrollbar flex min-w-0 snap-x snap-proximity items-center gap-1.5 overflow-x-auto overscroll-x-contain sm:gap-2"
            >
              {photos.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  aria-label={labelFor(i)}
                  aria-pressed={i === active}
                  onClick={() => choose(i)}
                  onKeyDown={(event) => handleThumbKey(event, i)}
                  className={cn(
                    'relative h-12 min-w-[3.25rem] flex-1 basis-0 snap-start overflow-hidden rounded-xl border-2 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#195966] motion-safe:transition-colors sm:h-16 sm:min-w-[4.5rem]',
                    i === active
                      ? 'border-[#237e83] bg-teal-50 forced-colors:border-[Highlight]'
                      : 'border-sky-100 bg-sky-50/50 hover:border-teal-600',
                  )}
                >
                  <ScooterImage
                    src={img}
                    alt=""
                    hue={scooter.hue}
                    width={192}
                    height={144}

                    thumbnail
                    className="h-full w-full [--photo-thumb:2.75rem] sm:[--photo-thumb:3.75rem]"
                  />
                  {i === active && (
                    <span className="pointer-events-none absolute right-0.5 top-0.5 grid h-4 w-4 place-items-center rounded-full border border-teal-800 bg-white text-teal-900">
                      <Check size={10} strokeWidth={3} aria-hidden="true" />
                    </span>
                  )}
                </button>
              ))}
            </div>
            <button type="button" className={arrowClass} onClick={() => advance(1)} aria-label={bn ? 'পরের ছবি' : 'Next photo'}>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
          <p role="status" className="mt-1.5 text-center text-xs font-semibold tabular-nums text-[#3c5861]">
            <span className="sr-only">{position}</span>
            <span aria-hidden="true">{number(active + 1)} / {number(photos.length)}</span>
          </p>
        </div>
      )}
    </section>
  );
}

export function ScooterGallery({ scooter }) {
  return <GalleryPanel key={scooter.id} scooter={scooter} />;
}
