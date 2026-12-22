'use client';

import { brandLabel, modelLabel } from '@/lib/car-brands';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Heart, MessageCircle, Star } from 'lucide-react';
import { carTitle, formatEuro, formatKm } from '@/lib/cars';
import { fuelLabel } from '@/lib/labels';
import type { TradeLabel } from '@/lib/trade';
import type { Car } from '@/types';
import { FeedCardPhoto } from '@/components/FeedCardPhoto';
import TradeBadge from '@/components/TradeBadge';

type Props = {
  car: Car;
  trade?: TradeLabel | null;
  onLike?: (car: Car) => void;
  liking?: boolean;
  liked?: boolean;
  onOffer?: (car: Car) => void;
  offerId?: string;
  onMessage?: (car: Car) => void;
  messaging?: boolean;
  photoActions?: ReactNode;
  /** Kept for call-site compatibility: every list now uses the one card. */
  minimalHome?: boolean;
  /** A brand/model pair from the user's preferences. */
  favoriteModel?: boolean;
  /** Explicitly enable offer/message controls only on saved listings. */
  showQuickActions?: boolean;
};

/** City for the card, or null when the listing left it empty or as a placeholder like "-". */
export function cardCity(city: string | undefined | null) {
  const value = city?.trim() ?? '';
  return /^[A-Za-zÀ-žА-я]/.test(value) ? value : null;
}

export default function MarketplaceV13Card({ car, trade, onLike, liking = false, liked = false, onOffer, offerId, onMessage, messaging = false, photoActions, showQuickActions = false, favoriteModel = false }: Props) {
  const title = carTitle(car);
  const city = cardCity(car.city);
  const hasOfferAction = Boolean(onOffer || offerId);
  const hasTopOverlay = Boolean(onLike || photoActions);
  // One line under the name; missing facts are left out, never shown as "Nije navedeno".
  const facts = [
    car.year ? String(car.year) : null,
    car.mileage != null ? formatKm(car.mileage) : null,
    car.specs.fuelType ? fuelLabel(car.specs.fuelType) : null,
    city,
  ].filter(Boolean).join(' · ');

  return (
    <article className="listing-card group/card relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-surface bg-card-surface text-app-primary">
      <Link href={`/car/${car.id}`} aria-label={`Pogledaj oglas: ${title}`} className="absolute inset-0 z-10 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-500" />

      <div className="relative aspect-[2/1] sm:aspect-[16/10] w-full shrink-0 overflow-hidden bg-elevated">
        <div className="absolute inset-0 [&>div]:!aspect-auto [&>div]:!h-full">
          <FeedCardPhoto car={car} showDemoBadge={false} />
        </div>
        {/* Shade only the strip the badges sit on; the rest of the photo stays as shot. */}
        {hasTopOverlay && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/35 to-transparent" />}
        <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-2">
          {photoActions}
          {onLike && (
            <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onLike(car); }} disabled={liking}
              aria-label={`${liked ? 'Sačuvano:' : 'Sačuvaj'} ${brandLabel(car.brand)} ${modelLabel(car.model)}`}
              aria-pressed={liked}
              className={`listing-overlay-button pointer-events-auto ${liked ? 'is-active' : ''}`}
              title={liked ? 'Oglas je sačuvan' : 'Sačuvaj oglas'}>
              <Heart size={17} fill={liked ? 'currentColor' : 'none'} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        {!car.ownerId && <span className="pointer-events-none absolute bottom-2.5 left-3 z-20 rounded-[4px] bg-black/60 px-1.5 py-0.5 text-[12px] font-semibold text-white">Demo</span>}
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col gap-1.5 p-3 [container-type:inline-size]">
        <h2 title={title} className="truncate text-[17px] font-bold leading-snug">{brandLabel(car.brand)} {modelLabel(car.model)}</h2>
        <p title={facts || undefined} className="truncate text-[length:clamp(11px,4.6cqw,13px)] leading-snug ![text-wrap:nowrap] text-app-secondary tabular-nums">{facts || 'Srbija'}</p>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <strong className="whitespace-nowrap text-[22px] font-extrabold leading-tight tabular-nums">{formatEuro(car.price)}</strong>
          {trade && <TradeBadge trade={trade} variant="soft" />}
        </div>
        {favoriteModel && (
          <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-[4px] bg-brand-500/15 px-1.5 py-1 text-[12px] font-semibold leading-none text-brand-text">
            <Star size={12} fill="currentColor" aria-hidden="true" />Omiljeni model
          </span>
        )}

        {showQuickActions && (hasOfferAction || onMessage) && (
          <div className="relative z-20 mt-auto flex min-w-0 items-stretch gap-2 pt-2">
            {offerId ? (
              <Link href={`/messages?tab=offers&offer=${offerId}`} aria-label={`Pogledaj ponudu za ${title}`}
                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center rounded-[10px] border border-brand-500/40 bg-brand-500/10 px-3 text-[13px] font-semibold leading-none text-brand-text transition-colors hover:bg-brand-500/20">
                Pogledaj ponudu
              </Link>
            ) : onOffer ? (
              <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onOffer(car); }}
                aria-label={`Ponudi zamenu za ${title}`}
                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center rounded-[10px] bg-brand-500 px-3 text-[13px] font-semibold leading-none text-on-accent transition-colors hover:bg-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                Ponudi zamenu
              </button>
            ) : null}
            {onMessage && (
              <button type="button" disabled={messaging} aria-label={`Pošalji poruku za ${title}`} title="Pošalji poruku vlasniku"
                onClick={(event) => { event.preventDefault(); event.stopPropagation(); onMessage(car); }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-surface text-app-secondary transition-colors hover:bg-hover-surface hover:text-app-primary disabled:opacity-50"
                aria-busy={messaging}>
                <MessageCircle size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
