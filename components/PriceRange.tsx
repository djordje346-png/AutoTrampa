'use client';

import { formatEuro } from '@/lib/cars';

/** Non-linear stops: most cars here are cheap, so the low end gets the room. */
const STOPS = [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 12000, 14000, 16000, 18000, 20000, 25000, 30000, 40000, 60000];
const LAST = STOPS.length - 1;
const TOP_UPS = [0, 1000, 3000, 5000];

interface PriceRangeProps {
  min: number | null;
  max: number | null;
  /** Prices of the listings, for the bars. */
  prices: number[];
  /** Value of the car offered in the swap, when there is one. */
  myPrice: number | null;
  onChange: (patch: { priceMin?: number | null; priceMax?: number | null }) => void;
}

/** Position of a price on the slider, between stops in proportion. */
function position(price: number) {
  const next = STOPS.findIndex(stop => stop >= price);
  if (next === -1) return LAST;
  if (next === 0) return 0;
  return next - 1 + (price - STOPS[next - 1]) / (STOPS[next] - STOPS[next - 1]);
}

/** "How much may it cost": listing counts per price, a two-ended slider and, with a car, the top-up in words. */
export default function PriceRange({ min, max, prices, myPrice, onChange }: PriceRangeProps) {
  const low = min === null ? 0 : position(min);
  const high = max === null ? LAST : position(max);
  const bars = STOPS.slice(0, LAST).map((from, i) => prices.filter(price => price >= from && (i === LAST - 1 || price < STOPS[i + 1])).length);
  const tallest = Math.max(1, ...bars);
  const percent = (at: number) => `${(at / LAST) * 100}%`;

  const headline = min === null && max === null ? 'Svaka cena'
    : min === null ? `do ${formatEuro(max!)}`
    : max === null ? `od ${formatEuro(min)}`
    : `${formatEuro(min)} – ${formatEuro(max)}`;
  const gap = myPrice === null || max === null ? null : max - myPrice;

  return (
    <div role="group" aria-label="Cena" className="rounded-2xl bg-brand-dark p-4">
      <p className="text-[13px] font-semibold text-brand-dark-secondary">{myPrice === null ? 'Cena auta koji tražiš' : `Tvoj auto vredi ${formatEuro(myPrice)}. Tražiš:`}</p>
      <p className="text-[28px] font-extrabold leading-tight text-brand-dark-primary tabular-nums">{headline}</p>
      {gap !== null && (
        <p className="text-[13px] font-semibold text-brand-500">{gap > 0 ? `doplaćuješ najviše ${formatEuro(gap)}` : 'bez tvoje doplate'}</p>
      )}

      <div className="relative mx-3 mt-6">
        <div className="flex h-16 items-end gap-[2px]" aria-hidden="true">
          {bars.map((count, i) => (
            <span key={i} className={`flex-1 rounded-t-sm ${i + 1 > low && i < high ? 'bg-brand-500' : 'bg-white/15'}`} style={{ height: count ? `${18 + (count / tallest) * 82}%` : '3px' }} />
          ))}
        </div>
        {myPrice !== null && (
          <span aria-hidden="true" className="absolute -top-1 bottom-0 w-0.5 -translate-x-1/2 bg-white" style={{ left: percent(position(myPrice)) }}>
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold text-white">tvoj auto</span>
          </span>
        )}
        <div className="range-pair">
          <span className="range-track" style={{ left: percent(low), right: `${100 - (high / LAST) * 100}%` }} />
          <input type="range" min={0} max={LAST} step={1} value={Math.round(low)} aria-label="Najniža cena" aria-valuetext={min === null ? 'bez donje granice' : formatEuro(min)}
            onChange={e => { const i = Math.min(Number(e.target.value), Math.round(high) - 1); onChange({ priceMin: i <= 0 ? null : STOPS[i] }); }} />
          <input type="range" min={0} max={LAST} step={1} value={Math.round(high)} aria-label="Najviša cena" aria-valuetext={max === null ? 'bez gornje granice' : formatEuro(max)}
            onChange={e => { const i = Math.max(Number(e.target.value), Math.round(low) + 1); onChange({ priceMax: i >= LAST ? null : STOPS[i] }); }} />
        </div>
      </div>

      {myPrice !== null && (
        <div className="mt-4 flex flex-wrap gap-2">
          {TOP_UPS.map(topUp => {
            const value = myPrice + topUp;
            const on = max === value && min === null;
            return (
              <button key={topUp} type="button" aria-pressed={on} onClick={() => onChange({ priceMin: null, priceMax: on ? null : value })}
                className={`control-focus min-h-[40px] rounded-full px-3.5 text-[13px] font-semibold ${on ? 'bg-brand-500 text-on-accent' : 'bg-white/10 text-brand-dark-primary'}`}>
                {topUp === 0 ? 'Bez doplate' : `Doplata do ${formatEuro(topUp)}`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
