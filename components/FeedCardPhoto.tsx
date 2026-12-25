'use client';

import { useState } from 'react';
import { CarFront, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { carTitle } from '@/lib/cars';
import { getCarImages, type Car } from '@/types';

/** Uploaded photos have a resized copy; if that fails (e.g. quota), the original is used. */
function smaller(src: string, width: number) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=70`;
}

/** Fade in photos that are still on their way; ones already here (cache, first paint) just show. */
function fadeIn(photo: HTMLImageElement | null) {
  if (photo && !photo.complete) photo.dataset.loading = '';
}

interface FeedCardPhotoProps {
  car: Car;
  showDemoBadge?: boolean;
}

/** Compact feed gallery; the first saved image remains the cover. */
export function FeedCardPhoto({ car, showDemoBadge = true }: FeedCardPhotoProps) {
  const images = getCarImages(car).filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const title = carTitle(car);
  const hasMultipleImages = images.length > 1;
  const image = images[activeIndex];
  const [fullSize, setFullSize] = useState<string | null>(null);
  const resize = Boolean(image?.includes('.supabase.co/storage/v1/object/public/car-images/')) && fullSize !== image;

  function changeImage(direction: -1 | 1) {
    if (!hasMultipleImages) return;
    setImageFailed(false);
    setActiveIndex((index) => (index + direction + images.length) % images.length);
  }

  return (
    <div className="group/photo relative aspect-[16/9] w-full flex-shrink-0 overflow-hidden bg-elevated">
      {image && !imageFailed ? (
        <img
          key={image}
          ref={fadeIn}
          onLoad={(event) => { delete event.currentTarget.dataset.loading; }}
          src={resize ? smaller(image, 828) : image}
          srcSet={resize ? `${smaller(image, 640)} 640w, ${smaller(image, 828)} 828w` : undefined}
          sizes={resize ? '(min-width: 1200px) 400px, (min-width: 640px) 50vw, 100vw' : undefined}
          alt={`${title}, fotografija ${activeIndex + 1}`}
          loading="lazy"
          decoding="async"
          onError={() => (resize ? setFullSize(image) : setImageFailed(true))}
          className="absolute inset-0 h-full w-full object-cover motion-photo desktop:group-hover/card:scale-[1.025]"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-elevated via-app to-elevated text-app-muted dark:from-elevated dark:via-app dark:to-elevated">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-app-secondary shadow-sm dark:bg-elevated dark:text-app-secondary">
            {image ? <ImageOff size={21} aria-hidden="true" /> : <CarFront size={23} aria-hidden="true" />}
          </span>
          <span className="text-xs font-medium">{image ? 'Fotografija nije dostupna' : 'Vozilo bez fotografije'}</span>
        </div>
      )}

      {showDemoBadge && !car.ownerId && (
        <span className="pointer-events-none absolute left-3 top-3 z-10 rounded bg-black/70 px-2 py-1 text-[12px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
          Demo
        </span>
      )}

      {hasMultipleImages && (
        <>
          <button
            type="button"
            onClick={(event) => { event.preventDefault(); event.stopPropagation(); changeImage(-1); }}
            aria-label={`Prethodna fotografija vozila ${title}`}
            className="pointer-events-auto absolute left-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/55 text-white opacity-0 shadow-sm backdrop-blur-sm transition duration-150 hover:bg-black/75 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 desktop:flex desktop:group-hover/card:opacity-100"
          >
            <ChevronLeft size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(event) => { event.preventDefault(); event.stopPropagation(); changeImage(1); }}
            aria-label={`Sledeća fotografija vozila ${title}`}
            className="pointer-events-auto absolute right-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/55 text-white opacity-0 shadow-sm backdrop-blur-sm transition duration-150 hover:bg-black/75 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 desktop:flex desktop:group-hover/card:opacity-100"
          >
            <ChevronRight size={19} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
