import { formatEuro } from '@/lib/cars';

interface PricedListing {
  brand: string;
  model: string;
  year: number | null;
  price: number;
}

export interface PriceHint {
  tone: 'high' | 'low';
  message: string;
  median: number;
  sampleSize: number;
}

/** Fewer comparable listings than this and a median says nothing useful. */
const MIN_COMPARABLES = 3;
/** Same model within this many model years counts as comparable. */
const YEAR_WINDOW = 2;
/** Flag prices this far above or below the comparable median. */
const HIGH_RATIO = 1.4;
const LOW_RATIO = 0.6;

const norm = (value: string) => value.trim().toLowerCase();

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * A soft reality check for the asking price, never a validation error.
 *
 * The doplata on every listing is computed from owner-declared prices, so an
 * inflated price quietly tilts every comparison in the owner's favour. This
 * compares the price with the median of the same brand and model within a
 * couple of model years, and returns a hint only when there are enough of
 * them and the price is clearly out of line.
 */
export function checkPrice(
  candidate: { brand: string; model: string; year: number | null; price: number },
  listings: PricedListing[],
): PriceHint | null {
  if (!candidate.brand.trim() || !candidate.model.trim() || !(candidate.price > 0)) return null;

  const brand = norm(candidate.brand);
  const model = norm(candidate.model);
  const prices = listings
    .filter((car) =>
      norm(car.brand) === brand &&
      norm(car.model) === model &&
      car.price > 0 &&
      (candidate.year == null || car.year == null || Math.abs(car.year - candidate.year) <= YEAR_WINDOW),
    )
    .map((car) => car.price);

  if (prices.length < MIN_COMPARABLES) return null;

  const typical = median(prices);
  const ratio = candidate.price / typical;
  if (ratio > HIGH_RATIO) {
    return {
      tone: 'high',
      median: typical,
      sampleSize: prices.length,
      message: `Vrednost je znatno iznad sličnih oglasa (oko ${formatEuro(typical)}). Previsoka vrednost daje nerealnu doplatu i odbija ponude.`,
    };
  }
  if (ratio < LOW_RATIO) {
    return {
      tone: 'low',
      median: typical,
      sampleSize: prices.length,
      message: `Vrednost je znatno ispod sličnih oglasa (oko ${formatEuro(typical)}). Proveri da nisi izostavio cifru.`,
    };
  }
  return null;
}
