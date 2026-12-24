'use client';

import { distanceBetweenCitiesKm, hasCityCoordinates } from '@/lib/city-coordinates';
import { useMemo } from 'react';
import type { Car } from '@/types';
import { modelFamily, sameBrand } from '@/lib/car-brands';
import { rankListings, type CarPreferences } from '@/lib/listing-ranking';
import { DEFAULT_FILTERS, type SearchFilters } from '@/hooks/use-search-prefs';

/**
 * Convert stored displacement values to cm³.
 * Handles "2.0L", "1,9 l", "1995 cm3", and "1.998 cm³".
 */
function displacementCm3(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const value = raw.trim().toLowerCase().replace(/\s+/g, '');
  const match = value.match(/\d+(?:[.,]\d+)?/);
  if (!match) return null;
  const token = match[0];
  const inLitres = /(?:l|litara|liter)/.test(value);
  if (inLitres) {
    const litres = Number(token.replace(',', '.'));
    return litres > 0 && litres < 25 ? Math.round(litres * 1000) : null;
  }
  const numeric = Number(token.replace(/[.,]/g, token.includes('.') && token.split('.')[1]?.length === 3 ? '' : '.'));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  // Older listings can store just "1.9" instead of "1.9L".
  return numeric < 25 ? Math.round(numeric * 1000) : Math.round(numeric);
}

/** Matches the automatic family of gearboxes, including older free-text values. */
const AUTOMATIC_RE = /auto|dsg|cvt|tiptronic|steptronic|semi/i;

/**
 * The single place that turns a list of listings plus the chosen search
 * filters into what the screen shows. Feed, Pretraga and swipe all use it, so
 * a filter can never mean one thing on one screen and something else on the
 * other.
 *
 * Search filters are what the user is looking at right now (brand, fuel,
 * year…), the same for every garage car. Whether a listing suits the selected
 * car (budget, trade direction) is a separate question answered by
 * `partitionByPreferences` in lib/listing-ranking.ts. `myCar` is null when the
 * garage is empty, and the ordering then skips the value comparison.
 */
export function filterCars(
  cars: Car[],
  filters: SearchFilters,
  myCar: Pick<Car, 'price'> | null,
  prefs: CarPreferences,
  originCity = '',
): Car[] {
  const q = filters.query.trim().toLowerCase();

  const matched = cars.filter((car) => {
    if (filters.brand && !sameBrand(car.brand, filters.brand)) return false;
    // A family pick ("3 Series") also finds listings typed as "320d Touring".
    if (filters.model && car.model.toLocaleLowerCase().trim() !== filters.model.toLocaleLowerCase().trim()
      && modelFamily(car.brand, car.model) !== modelFamily(filters.brand ?? car.brand, filters.model)) return false;
    if (filters.bodyType && car.bodyType !== filters.bodyType) return false;
    if (filters.fuelType && car.specs.fuelType !== filters.fuelType) return false;
    if (filters.automaticOnly && !AUTOMATIC_RE.test(car.specs.transmission ?? '')) return false;
    if (filters.priceMin != null && car.price < filters.priceMin) return false;
    if (filters.priceMax != null && car.price > filters.priceMax) return false;
    if (filters.yearMin != null && (car.year == null || car.year < filters.yearMin)) return false;
    if (filters.yearMax != null && (car.year == null || car.year > filters.yearMax)) return false;
    if (filters.displacementMin != null || filters.displacementMax != null) {
      const cm3 = displacementCm3(car.specs.displacement);
      if (cm3 == null) return false;
      if (filters.displacementMin != null && cm3 < filters.displacementMin) return false;
      if (filters.displacementMax != null && cm3 > filters.displacementMax) return false;
    }

    if (q) {
      const haystack = `${car.brand} ${car.model} ${car.generation} ${car.city}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  const ranked = rankListings(matched, filters.sortBy, myCar, prefs, originCity);
  // Distance orders, it never hides: near ones first, the rest after, each in the chosen order.
  const near = nearTest(filters, originCity);
  return near ? [...ranked.filter(near), ...ranked.filter((car) => !near(car))] : ranked;
}

/** Whether a listing is within the chosen distance; null when no distance is chosen or the start is unknown. */
export function nearTest(filters: SearchFilters, originCity: string): ((car: Pick<Car, 'city'>) => boolean) | null {
  const limit = filters.maxDistance;
  if (limit == null || !hasCityCoordinates(originCity)) return null;
  return (car) => {
    const km = distanceBetweenCitiesKm(originCity, car.city);
    return km != null && km <= limit;
  };
}

/** Where the farther listings begin in a near-first list, or null when there is no such border. */
export function farStart(cars: Car[], filters: SearchFilters, originCity: string): number | null {
  const near = nearTest(filters, originCity);
  const index = near ? cars.findIndex((car) => !near(car)) : -1;
  return index === -1 ? null : index;
}

/**
 * Supplement a sparse filtered search with other listings, in the same order
 * rules. The caller keeps exact matches first and labels these as
 * alternatives, so relaxed criteria are never represented as exact results.
 */
export function getAlternativeCars(
  cars: Car[],
  exactMatches: Car[],
  filters: SearchFilters,
  myCar: Pick<Car, 'price'> | null,
  prefs: CarPreferences,
  originCity = '',
): Car[] {
  const exactIds = new Set(exactMatches.map(car => car.id));
  // The price limit is what the user can afford, so it is never relaxed.
  return filterCars(cars, { ...DEFAULT_FILTERS, sortBy: filters.sortBy, priceMin: filters.priceMin, priceMax: filters.priceMax, maxDistance: filters.maxDistance }, myCar, prefs, originCity)
    .filter(car => !exactIds.has(car.id));
}

export function useFilteredCars(
  cars: Car[],
  filters: SearchFilters,
  myCar: Pick<Car, 'price'> | null,
  prefs: CarPreferences,
  originCity = '',
): Car[] {
  return useMemo(
    () => filterCars(cars, filters, myCar, prefs, originCity),
    [cars, filters, myCar, prefs, originCity],
  );
}
