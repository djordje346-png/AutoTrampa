import { TRADE_TOLERANCE } from '@/lib/trade';
import { distanceBetweenCitiesKm } from '@/lib/city-coordinates';

/**
 * Preferences and ordering for listings, per garage car.
 *
 * Preferences belong to the car the user is offering (each of up to three
 * garage cars has its own). They answer "what would I accept for this car":
 * how much I am willing to pay on top, whether I want to receive cash, and
 * which way the trade should go. Those are hard rules: a listing that breaks
 * them is not a candidate for this car, so screens show it separately under
 * "Van preferencija" instead of mixing it in.
 *
 * Softer wishes (radius, body styles, favourite models) and the value gap feed
 * one combined score, so no single rule silently overrides the others.
 */

interface Listing {
  id: string;
  brand: string;
  model: string;
  price: number;
  city: string;
  bodyType?: string | null;
}

interface MyCar {
  price: number;
  city?: string;
}

export type TradeDirection = 'all' | 'similar' | 'cheaper' | 'expensive';

export interface CarPreferences {
  /** Most the user will pay on top; null = no cap. */
  budget: number | null;
  /** Only even swaps or swaps where the user receives cash. */
  noTopUp: boolean;
  /** 'cheaper' = the other car is cheaper, so the user receives cash. */
  tradePreference: TradeDirection;
  /** With 'cheaper': the least cash the user wants to receive. */
  minReceived: number;
  radius: number;
  bodyPrefs: string[];
  favoriteModels: string[];
  prioritizeFavoriteModels: boolean;
}

export type ListingSort = 'trade' | 'newest' | 'price-asc' | 'price-desc' | 'year-desc';

const modelKey = (brand: string, model: string) => `${brand}::${model}`.toLocaleLowerCase('sr').trim();

/**
 * Whether a listing is acceptable for the user's car under that car's
 * preferences. Without a car there is nothing to compare, so everything is.
 */
export function matchesCarPreferences(car: Listing, myCar: MyCar | null, prefs: CarPreferences): boolean {
  if (!myCar) return true;
  const diff = car.price - myCar.price; // > 0: the user pays on top

  if (prefs.noTopUp && diff > TRADE_TOLERANCE) return false;
  if (!prefs.noTopUp && prefs.budget != null && prefs.budget > 0 && diff > prefs.budget) return false;

  switch (prefs.tradePreference) {
    case 'similar':
      return Math.abs(diff) < TRADE_TOLERANCE;
    case 'cheaper':
      if (diff >= -TRADE_TOLERANCE) return false;
      return !(prefs.minReceived > 0 && -diff < prefs.minReceived);
    case 'expensive':
      return diff > TRADE_TOLERANCE;
    default:
      return true;
  }
}

/** Splits listings into those that fit the car's preferences and the rest, keeping order. */
export function partitionByPreferences<T extends Listing>(cars: T[], myCar: MyCar | null, prefs: CarPreferences) {
  const matching: T[] = [];
  const outside: T[] = [];
  for (const car of cars) (matchesCarPreferences(car, myCar, prefs) ? matching : outside).push(car);
  return { matching, outside };
}

const WEIGHTS = {
  value: 3,
  favorite: 2,
  distance: 1.5,
  body: 1,
};

/** How far past the radius a car still earns some distance credit. */
const DISTANCE_FALLOFF_KM = 300;

function score(car: Listing, myCar: MyCar | null, prefs: CarPreferences, originCity: string, favorites: Set<string>): number {
  let total = 0;

  if (myCar) {
    // 1 for an even swap, falling to 0 at half the user's car value (at least 2.000 €).
    const scale = Math.max(myCar.price * 0.5, 2000);
    total += WEIGHTS.value * Math.max(0, 1 - Math.abs(car.price - myCar.price) / scale);
  }

  if (prefs.prioritizeFavoriteModels && favorites.has(modelKey(car.brand, car.model))) total += WEIGHTS.favorite;

  if (car.bodyType && prefs.bodyPrefs.includes(car.bodyType)) total += WEIGHTS.body;

  if (originCity.trim() && prefs.radius > 0) {
    const distance = distanceBetweenCitiesKm(originCity, car.city);
    if (distance == null) total += WEIGHTS.distance * 0.3;
    else if (distance <= prefs.radius) total += WEIGHTS.distance;
    else total += WEIGHTS.distance * Math.max(0, 1 - (distance - prefs.radius) / DISTANCE_FALLOFF_KM);
  }

  return total;
}

/**
 * Orders listings. An explicit sort (price, year) is honoured as chosen. The
 * default, "Najbolja zamena", is one combined score of value gap, favourite
 * models, distance and body styles; ties keep the incoming order (newest first).
 */
export function rankListings<T extends Listing & { year?: number | null }>(
  cars: T[],
  sortBy: ListingSort,
  myCar: MyCar | null,
  prefs: CarPreferences,
  originCity = '',
): T[] {
  return realFirst(rankAll(cars, sortBy, myCar, prefs, originCity));
}

/**
 * Demo listings (no owner) cannot take offers, so they always follow the real
 * ones, keeping whatever order they had among themselves.
 */
export function realFirst<T>(cars: T[]): T[] {
  const isDemo = (car: T) => !(car as { ownerId?: string | null }).ownerId;
  return [...cars.filter((car) => !isDemo(car)), ...cars.filter(isDemo)];
}

function rankAll<T extends Listing & { year?: number | null }>(
  cars: T[],
  sortBy: ListingSort,
  myCar: MyCar | null,
  prefs: CarPreferences,
  originCity: string,
): T[] {
  const indexed = cars.map((car, index) => ({ car, index }));
  const byIndex = (a: { index: number }, b: { index: number }) => a.index - b.index;

  switch (sortBy) {
    case 'newest':
      // The incoming list is newest first already.
      return cars.slice();
    case 'price-asc':
      return indexed.sort((a, b) => a.car.price - b.car.price || byIndex(a, b)).map(({ car }) => car);
    case 'price-desc':
      return indexed.sort((a, b) => b.car.price - a.car.price || byIndex(a, b)).map(({ car }) => car);
    case 'year-desc':
      return indexed.sort((a, b) => {
        const ya = a.car.year ?? null;
        const yb = b.car.year ?? null;
        if (ya == null || yb == null) return ya == null ? (yb == null ? byIndex(a, b) : 1) : -1;
        return yb - ya || byIndex(a, b);
      }).map(({ car }) => car);
    default: {
      const favorites = new Set(prefs.favoriteModels.map((key) => key.toLocaleLowerCase('sr').trim()));
      return indexed
        .map((entry) => ({ ...entry, score: score(entry.car, myCar, prefs, originCity, favorites) }))
        .sort((a, b) => b.score - a.score || byIndex(a, b))
        .map(({ car }) => car);
    }
  }
}
