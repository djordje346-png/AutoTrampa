import { formatEuro } from '@/lib/cars';

/** Price gap below which a swap counts as even money. */
export const TRADE_TOLERANCE = 200;

export type TradeTone = 'even' | 'they-add' | 'you-add';

export interface TradeLabel {
  tone: TradeTone;
  /** other.price - myCar.price */
  diff: number;
  /** Full sentence for badges, e.g. "Doplata tebi 700 €". */
  label: string;
  /** Compact form for tight spots, with the active-car perspective included. */
  short: string;
}

interface Priced {
  price: number;
}


/** Returns true if a car's top-up falls within the user's budget. */
export function isWithinBudget(car: Priced, myCar: Priced, budget: number | null): boolean {
  // Zero is an unset/neutral budget, not a request for a zero-euro top-up.
  if (budget == null || budget <= 0) return false;
  return car.price - myCar.price <= budget;
}

/**
 * The core of the product: what the swap costs either side.
 * Single source of truth — feed, search and detail all render this.
 */
export function getTradeLabel(myCar: Priced, other: Priced): TradeLabel {
  const diff = other.price - myCar.price;

  if (Math.abs(diff) < TRADE_TOLERANCE) {
    return {
      tone: 'even',
      diff,
      label: 'Ravna zamena',
      short: 'Ravna zamena',
    };
  }

  if (diff > 0) {
    return {
      tone: 'you-add',
      diff,
      label: `Tvoja doplata ${formatEuro(diff)}`,
      short: `Ti +${formatEuro(diff)}`,
    };
  }

  return {
    tone: 'they-add',
    diff,
    label: `Doplata tebi ${formatEuro(Math.abs(diff))}`,
    short: `Tebi +${formatEuro(Math.abs(diff))}`,
  };
}
