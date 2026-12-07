interface Priced {
  id: string;
  price: number;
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
 *   3. alternatives outside the filters (already checked against the car's
 *      preferences by the caller)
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
