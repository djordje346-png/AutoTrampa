import { TRADE_TOLERANCE } from '@/lib/trade';

interface Priced {
  id: string;
  price: number;
}

/**
 * Without an explicit budget, "the same budget" means a car of similar value:
 * within this share of the user's own car price either way.
 */
const SIMILAR_VALUE_SHARE = 0.35;

/**
 * Whether a listing outside the search filters is still a sensible trade for
 * the user's car. Mirrors the feed's budget rules: "no top-up" means the user
 * pays (almost) nothing, a budget caps what they pay, and with neither the
 * car must be of similar value. Without a car there is nothing to compare.
 */
export function isWithinTradeBudget(
  car: Priced,
  myCar: Priced | null,
  budget: number | null,
  noTopUp: boolean,
): boolean {
  if (!myCar) return true;
  const diff = car.price - myCar.price;
  if (noTopUp) return diff <= TRADE_TOLERANCE;
  if (budget != null && budget > 0) return diff <= budget;
  return Math.abs(diff) <= Math.max(TRADE_TOLERANCE, myCar.price * SIMILAR_VALUE_SHARE);
}

export interface SwipeQueue<T> {
  cars: T[];
  /** Index of the first card that is outside the filters, or null if none. */
  firstAlternativeIndex: number | null;
}

/**
 * The order cards come up in swipe mode:
 *   1. reciprocal smart swaps that match the filters, best score first
 *   2. the rest of the filtered listings, in the feed's own order
 *   3. alternatives outside the filters (already budget-checked by the caller)
 * so a narrow search never ends the deck after a handful of cards.
 */
export function buildSwipeQueue<T extends Priced>(
  exact: T[],
  alternatives: T[],
  smartScores: Map<string, number>,
): SwipeQueue<T> {
  const smart = exact
    .filter((car) => smartScores.has(car.id))
    .sort((a, b) => (smartScores.get(b.id) ?? 0) - (smartScores.get(a.id) ?? 0));
  const rest = exact.filter((car) => !smartScores.has(car.id));
  const exactIds = new Set(exact.map((car) => car.id));
  const extra = alternatives.filter((car) => !exactIds.has(car.id));
  const head = [...smart, ...rest];
  return {
    cars: [...head, ...extra],
    firstAlternativeIndex: extra.length > 0 ? head.length : null,
  };
}
