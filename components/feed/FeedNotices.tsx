'use client';

import { SlidersHorizontal } from 'lucide-react';
import { DesktopFeedOverview } from '@/components/DesktopFeedOverview';
import { MobilePreferences } from '@/components/MobilePreferences';
import type { FeedState } from '@/components/feed/use-feed-state';
import type { SearchFilters } from '@/hooks/use-search-prefs';

/** Newer = this model year or later. */
const NEWER_FROM_YEAR = 2015;

/**
 * Quick filters are shortcuts for the real search filters, so they are
 * counted, saved and cleared like any other filter. "Svi oglasi" clears the
 * filters the chips stand for.
 */
const QUICK_FILTERS: {
  key: string;
  label: string;
  isOn: (filters: SearchFilters) => boolean;
  toggle: (filters: SearchFilters) => Partial<SearchFilters>;
}[] = [
  {
    key: 'all', label: 'Svi oglasi', isOn: () => false,
    toggle: () => ({ fuelType: null, automaticOnly: false, bodyType: null, yearMin: null }),
  },
  { key: 'diesel', label: 'Dizel', isOn: (f) => f.fuelType === 'Diesel', toggle: (f) => ({ fuelType: f.fuelType === 'Diesel' ? null : 'Diesel' }) },
  { key: 'petrol', label: 'Benzin', isOn: (f) => f.fuelType === 'Petrol', toggle: (f) => ({ fuelType: f.fuelType === 'Petrol' ? null : 'Petrol' }) },
  { key: 'automatic', label: 'Automatik', isOn: (f) => f.automaticOnly, toggle: (f) => ({ automaticOnly: !f.automaticOnly }) },
  { key: 'suv', label: 'SUV', isOn: (f) => f.bodyType === 'SUV', toggle: (f) => ({ bodyType: f.bodyType === 'SUV' ? null : 'SUV' }) },
  {
    key: 'newer', label: 'Noviji', isOn: (f) => f.yearMin != null && f.yearMin >= NEWER_FROM_YEAR,
    toggle: (f) => ({ yearMin: f.yearMin != null && f.yearMin >= NEWER_FROM_YEAR ? null : NEWER_FROM_YEAR }),
  },
];

/** Prompts above the grid: smart swaps, add-your-car, sign-in and no-results states. */
export function FeedNotices({ feed }: { feed: FeedState }) {
  const { marketplaceReady, cars, selectedCar, selectedId, selectCar, canAddCar, isLoggedIn, authReady, requireAuth, viewMode, setSwipeIndex, filters, updateFilters, outsidePreferenceCars, resetFilters, setFiltersOpen, filteredCars, alternativeCars, handleAddListing, enterSwipeMode, activeFilters } = feed;

  return (
    <>
        {viewMode === 'grid' && isLoggedIn && selectedCar && (
          <div className="app-container mt-4 hidden desktop:block">
            <DesktopFeedOverview
              cars={cars}
              selectedCar={selectedCar}
              selectedId={selectedId}
              selectCar={selectCar}
              canAddCar={canAddCar}
              onAddCar={handleAddListing}
              onOpenSwipe={() => enterSwipeMode()}
            />
          </div>
        )}

        {viewMode === 'grid' && authReady && isLoggedIn && (
          <section className="app-container mt-3 space-y-3" aria-label="Moje preferencije i brzi filteri">
            {selectedCar && (
              <div className="desktop:hidden flex min-w-0 items-center justify-between gap-2 rounded-xl border border-surface bg-card-surface px-3 py-2 dark:border-surface">
                <div className="flex min-w-0 items-center gap-2">
                  {selectedCar.image && <img src={selectedCar.image} alt="" className="h-9 w-11 shrink-0 rounded-lg object-cover" />}
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-app-muted">Izabrani automobil</p>
                    <p className="truncate text-xs font-bold text-app-primary">{selectedCar.brand} {selectedCar.model}</p>
                  </div>
                </div>
                <MobilePreferences key={selectedCar.id} hasGarageCar compactTrigger />
              </div>
            )}
            <div className="min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-app-primary dark:text-app-primary">Brzi filteri</h2>
                <button type="button" onClick={() => setFiltersOpen(true)} aria-label={`Svi filteri${activeFilters > 0 ? ` (${activeFilters} aktivnih)` : ''}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-text"><SlidersHorizontal size={13}/> Svi filteri{activeFilters > 0 && <span className="ml-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1.5 text-[10px] font-bold text-on-accent">{activeFilters}</span>}</button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" aria-label="Brzi filteri">
                {QUICK_FILTERS.map(({ key, label, isOn, toggle }) => {
                  const on = key === 'all' ? !QUICK_FILTERS.some((chip) => chip.key !== 'all' && chip.isOn(filters)) : isOn(filters);
                  return (
                    <button key={key} type="button" aria-pressed={on} onClick={() => { updateFilters(toggle(filters)); setSwipeIndex(0); }} className={`control-focus shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${on ? 'border-control bg-control text-control-foreground' : 'border-surface bg-elevated text-app-secondary dark:border-surface'}`}>{label}</button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {viewMode === 'grid' && authReady && isLoggedIn && cars.length === 0 && (
          <div className="app-container mt-3 flex flex-col gap-2 rounded-2xl border border-brand-500/30 bg-brand-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-brand-text">Dodaj svoj auto da vidiš doplatu</p>
              <p className="mt-0.5 text-xs text-app-secondary dark:text-app-secondary">
                Doplata je razlika između tvog i tuđeg vozila. Bez auta u garaži nemamo sa čime da je
                uporedimo, pa je trenutno ne prikazujemo.
              </p>
            </div>
            <button
              onClick={handleAddListing}
              className="btn-primary flex-shrink-0 text-xs"
            >
              Dodaj auto
            </button>
          </div>
        )}

        {authReady && !isLoggedIn && (
          <div className="app-container mt-3 flex flex-col gap-2 rounded-2xl border border-brand-500/30 bg-brand-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-brand-text">Koliko je doplata za tebe?</p>
              <p className="mt-0.5 text-xs text-app-secondary dark:text-app-secondary">
                Dodaj svoj auto u garažu i svaki oglas ti pokazuje razliku u ceni.
              </p>
            </div>
            <button
              onClick={() => requireAuth('Prijavi se i dodaj svoj auto')}
              className="btn-primary flex-shrink-0 text-xs"
            >
              Prijavi se
            </button>
          </div>
        )}

        {/* No results */}
        {filteredCars.length === 0 && alternativeCars.length === 0 && outsidePreferenceCars.length === 0 && marketplaceReady && (
          <div className="app-container pt-8 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-elevated flex items-center justify-center mb-3">
              <SlidersHorizontal size={24} className="text-app-muted" />
            </div>
            <p className="text-app-secondary dark:text-app-secondary font-semibold text-sm">Nema vozila po ovom filteru</p>
            <button onClick={() => { resetFilters(); setSwipeIndex(0); }} className="mt-2 text-brand-text text-xs font-semibold">Poništi filtere</button>
          </div>
        )}
    </>
  );
}
