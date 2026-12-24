'use client';

import { brandLabel, modelLabel } from '@/lib/car-brands';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Heart, MessageCircle, Star } from 'lucide-react';
import { carTitle, formatEuro, formatKm } from '@/lib/cars';
import { distanceBetweenCitiesKm } from '@/lib/city-coordinates';
import { fuelLabel } from '@/lib/labels';
import type { TradeLabel } from '@/lib/trade';
import type { Car } from '@/types';
import { FeedCardPhoto } from '@/components/FeedCardPhoto';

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
  /** City of the user's own car: the card then says how far this one is. */
  fromCity?: string | null;
  /** A brand/model pair from the user's preferences. */
  favoriteModel?: boolean;
  /** Explicitly enable offer/message controls only on saved listings. */
  showQuickActions?: boolean;
};

const TRADE_STRIP = {
  'they-add': { label: 'Doplata tebi', surface: 'bg-tone-positive-surface text-tone-positive' },
  'you-add': { label: 'Tvoja doplata', surface: 'bg-tone-negative-surface text-tone-negative' },
  even: { label: 'Ravna zamena', surface: 'bg-tone-info-surface text-tone-info' },
} as const;

/** City for the card, or null when the listing left it empty or as a placeholder like "-". */
export function cardCity(city: string | undefined | null) {
  const value = city?.trim() ?? '';
  return /^[A-Za-zÀ-žА-я]/.test(value) ? value : null;
}

export default function MarketplaceV13Card({ car, trade, onLike, liking = false, liked = false, onOffer, offerId, onMessage, messaging = false, photoActions, showQuickActions = false, favoriteModel = false, fromCity }: Props) {
  // Only a tap makes the heart pulse, not every saved card as the list loads.
  const [tapped, setTapped] = useState(false);
  const title = carTitle(car);
  const city = cardCity(car.city);
  const km = fromCity && city ? distanceBetweenCitiesKm(fromCity, car.city) : null;
  const place = city && km ? `${city}, ${Math.max(5, Math.round(km / 5) * 5)} km` : city;
  const hasOfferAction = Boolean(onOffer || offerId);
  const hasTopOverlay = Boolean(onLike || photoActions);
  // Missing facts are left out, never shown as "Nije navedeno". Narrow cards
  // show the two groups on two lines, wide ones on one.
  const usage = [car.year ? String(car.year) : null, car.mileage != null ? formatKm(car.mileage) : null].filter(Boolean).join(' · ');
  const origin = [car.specs.fuelType ? fuelLabel(car.specs.fuelType) : null, place].filter(Boolean).join(' · ');

  return (
    <article className="listing-card [container-type:inline-size] group/card relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-surface bg-card-surface text-app-primary">
      <Link href={`/car/${car.id}`} aria-label={`Pogledaj oglas: ${title}`} className="absolute inset-0 z-10 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-500" />

      <div className="listing-photo relative w-full shrink-0 overflow-hidden bg-elevated">
        <div className="absolute inset-0 [&>div]:!aspect-auto [&>div]:!h-full">
          <FeedCardPhoto car={car} showDemoBadge={false} />
        </div>
        {/* Shade only the strip the badges sit on; the rest of the photo stays as shot. */}
        {hasTopOverlay && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/35 to-transparent" />}
        <div className="pointer-events-none absolute right-2 top-2 z-20 flex items-center gap-2">
          {photoActions}
          {onLike && (
            <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); setTapped(true); onLike(car); }} disabled={liking}
              aria-label={`${liked ? 'Sačuvano:' : 'Sačuvaj'} ${brandLabel(car.brand)} ${modelLabel(car.model)}`}
              aria-pressed={liked}
              className={`listing-overlay-button pointer-events-auto ${liked ? 'is-active' : ''}`}
              title={liked ? 'Oglas je sačuvan' : 'Sačuvaj oglas'}>
              <Heart size={17} fill={liked ? 'currentColor' : 'none'} strokeWidth={2} aria-hidden="true" className={liked && tapped ? 'motion-heart' : undefined} />
            </button>
          )}
        </div>
        {!car.ownerId && <span className="pointer-events-none absolute bottom-2.5 left-3 z-20 rounded bg-black/60 px-1.5 py-0.5 text-[12px] font-semibold text-white">Demo</span>}
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <h2 title={title} className="listing-title text-[15px] font-bold leading-snug sm:text-[17px]">{brandLabel(car.brand)} {modelLabel(car.model)}</h2>
        <p className="listing-facts text-[12px] leading-snug text-app-secondary tabular-nums sm:text-[13px]">
          {usage || origin ? <>{usage && <span>{usage}</span>}{origin && <span>{origin}</span>}</> : <span>Srbija</span>}
        </p>
        {trade
          ? <p className="mt-auto pt-0.5 text-[13px] text-app-secondary">Vrednost <strong className="font-extrabold text-app-primary tabular-nums">{formatEuro(car.price)}</strong></p>
          : <strong className="whitespace-nowrap text-[20px] font-extrabold leading-tight tabular-nums sm:text-[22px]">{formatEuro(car.price)}</strong>}
        {favoriteModel && (
          <span className="mt-1 inline-flex w-fit items-center gap-1 rounded bg-brand-500/15 px-1.5 py-1 text-[12px] font-semibold leading-none text-brand-text">
            <Star size={12} fill="currentColor" aria-hidden="true" />Omiljeni model
          </span>
        )}

        {showQuickActions && (hasOfferAction || onMessage) && (
          <div className="relative z-20 mt-auto flex min-w-0 items-stretch gap-2 pt-2">
            {offerId ? (
              <Link href={`/messages?tab=offers&offer=${offerId}`} aria-label={`Pogledaj ponudu za ${title}`}
                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg border border-brand-500/40 bg-brand-500/10 px-3 text-[13px] font-semibold leading-none text-brand-text transition-colors hover:bg-brand-500/20">
                Pogledaj ponudu
              </Link>
            ) : onOffer ? (
              <button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); onOffer(car); }}
                aria-label={`Ponudi zamenu za ${title}`}
                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center rounded-lg bg-brand-500 px-3 text-[13px] font-semibold leading-none text-on-accent transition-colors hover:bg-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
                Ponudi zamenu
              </button>
            ) : null}
            {onMessage && (
              <button type="button" disabled={messaging} aria-label={`Pošalji poruku za ${title}`} title="Pošalji poruku vlasniku"
                onClick={(event) => { event.preventDefault(); event.stopPropagation(); onMessage(car); }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-surface text-app-secondary transition-colors hover:bg-hover-surface hover:text-app-primary disabled:opacity-50"
                aria-busy={messaging}>
                <MessageCircle size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {trade && (
        <p className={`listing-trade px-2.5 py-2 sm:px-3 ${TRADE_STRIP[trade.tone].surface}`} aria-label={trade.label}>
          <span className="text-[12px] font-semibold leading-tight">{TRADE_STRIP[trade.tone].label}</span>
          <strong className="whitespace-nowrap text-[20px] font-extrabold leading-tight tabular-nums">{trade.tone === 'even' ? 'Bez doplate' : formatEuro(Math.abs(trade.diff))}</strong>
        </p>
      )}
    </article>
  );
}
