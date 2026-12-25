'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { FeedCardPhoto } from '@/components/FeedCardPhoto';
import TradeBadge from '@/components/TradeBadge';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import { formatEuro, formatKm, formatYear } from '@/lib/cars';
import type { TradeLabel } from '@/lib/trade';
import type { Car } from '@/types';

interface Props {
  car: Car;
  trade: TradeLabel | null;
  offerId?: string;
  onOffer: (car: Car) => void;
  onRemove: (car: Car) => void;
}

/** A saved listing as one compact row, so a long list can be compared at a glance. */
export function SavedRow({ car, trade, offerId, onOffer, onRemove }: Props) {
  const title = `${brandLabel(car.brand)} ${modelLabel(car.model)}`;
  const facts = [car.year ? formatYear(car.year) : '', car.mileage === null ? '' : formatKm(car.mileage), car.city && car.city !== '-' ? car.city : ''].filter(Boolean).join(' · ');
  // Demo listings take no offers, so they get no button that would refuse.
  const canOffer = Boolean(car.ownerId) && car.status !== 'traded';

  return (
    <article className="relative flex min-w-0 gap-3 rounded-xl border border-surface bg-card-surface p-2.5">
      <div className="relative h-[92px] w-[112px] shrink-0 overflow-hidden rounded-lg bg-elevated [&>div]:!aspect-auto [&>div]:!h-full">
        <FeedCardPhoto car={car} showDemoBadge={false} />
        {!car.ownerId && <span className="absolute bottom-1 left-1 z-10 rounded bg-black/65 px-1.5 text-[12px] font-semibold leading-5 text-white">Demo</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="line-clamp-2 pr-10 text-[16px] font-bold leading-snug text-app-primary">
          {/* The link covers the whole row; the buttons sit above it. */}
          <Link href={`/car/${car.id}`} className="control-focus rounded after:absolute after:inset-0 after:rounded-xl">{title}</Link>
        </h2>
        <p className="truncate pr-10 text-[12px] leading-snug text-app-secondary tabular-nums">{facts}</p>
        {/* The action shares a line with the price: beside a long gap label it ran past the card. */}
        <div className="mt-1 flex min-h-[36px] min-w-0 items-center justify-between gap-2">
          <strong className="shrink-0 text-[18px] font-extrabold leading-tight text-app-primary tabular-nums">{formatEuro(car.price)}</strong>
          {offerId ? (
            <Link href={`/messages?tab=offers&offer=${offerId}`} aria-label={`Pogledaj ponudu za ${title}`} className="relative z-10 inline-flex min-h-[36px] items-center text-right text-[14px] font-semibold leading-tight text-brand-text after:absolute after:-inset-1">Ponuda poslata</Link>
          ) : canOffer ? (
            <button type="button" onClick={() => onOffer(car)} aria-label={`Ponudi zamenu za ${title}`} className="relative z-10 min-h-[36px] shrink-0 rounded-lg bg-brand-500 px-3 text-[14px] font-bold text-on-accent after:absolute after:-inset-1">Ponudi</button>
          ) : null}
        </div>
        {trade && <div className="mt-1 flex min-w-0 max-[359px]:[&_*]:!text-[12px]"><TradeBadge trade={trade} variant="soft" /></div>}
      </div>
      <button type="button" onClick={() => onRemove(car)} aria-label={`Ukloni ${title} iz sačuvanih`} className="control-focus absolute right-1 top-1 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg text-brand-text">
        <Heart size={19} fill="currentColor" aria-hidden="true" />
      </button>
    </article>
  );
}
