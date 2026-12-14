'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import { MobilePreferences } from '@/components/MobilePreferences';
import { DesktopFeedOverview } from '@/components/DesktopFeedOverview';
import type { FeedState } from '@/components/feed/use-feed-state';
import type { SearchFilters } from '@/hooks/use-search-prefs';

/** Newer = this model year or later. */
const NEWER_FROM_YEAR = 2015;

/**
 * Quick filters are shortcuts for the real search filters, so they are
 * counted, saved and cleared like any other filter. Benzin lives in the full
 * filter sheet; the row keeps only the shortcuts people reach for most.
 */
const QUICK_FILTERS: {
  key: string;
  label: string;
  isOn: (filters: SearchFilters) => boolean;
  toggle: (filters: SearchFilters) => Partial<SearchFilters>;
}[] = [
  { key: 'diesel', label: 'Dizel', isOn: (f) => f.fuelType === 'Diesel', toggle: (f) => ({ fuelType: f.fuelType === 'Diesel' ? null : 'Diesel' }) },
  { key: 'automatic', label: 'Automatik', isOn: (f) => f.automaticOnly, toggle: (f) => ({ automaticOnly: !f.automaticOnly }) },
  { key: 'suv', label: 'SUV', isOn: (f) => f.bodyType === 'SUV', toggle: (f) => ({ bodyType: f.bodyType === 'SUV' ? null : 'SUV' }) },
  {
    key: 'newer', label: `${NEWER_FROM_YEAR}+`, isOn: (f) => f.yearMin != null && f.yearMin >= NEWER_FROM_YEAR,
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
          <section className="app-container mt-3" aria-label="Filteri">
            {/* One row: the selected car's swap terms first (they decide what
                counts as a match), then the search shortcuts. The right edge
                fades so a cut-off chip reads as "scroll for more". */}
            <div
              className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide [mask-image:linear-gradient(to_right,#000_calc(100%-28px),transparent)] sm:[mask-image:none] sm:flex-wrap"
              aria-label="Brzi filteri"
            >
              {selectedCar && (
                <span className="flex shrink-0 items-center gap-2 desktop:hidden">
                  <MobilePreferences key={selectedCar.id} hasGarageCar chipTrigger listen />
                  <span className="h-6 shrink-0 border-l border-surface" aria-hidden="true" />
                </span>
              )}
              <button type="button" onClick={() => setFiltersOpen(true)} aria-label={`Svi filteri${activeFilters > 0 ? ` (${activeFilters} aktivnih)` : ''}`} className={`control-focus inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${activeFilters > 0 ? 'border-control text-app-primary' : 'border-surface bg-elevated text-app-secondary hover:bg-hover-surface'}`}>
                <SlidersHorizontal size={14} aria-hidden="true" />Filteri
                {activeFilters > 0 && <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-control px-1 text-[11px] font-bold text-control-foreground">{activeFilters}</span>}
              </button>
              {QUICK_FILTERS.map(({ key, label, isOn, toggle }) => {
                const on = isOn(filters);
                return (
                  <button key={key} type="button" aria-pressed={on} onClick={() => { updateFilters(toggle(filters)); setSwipeIndex(0); }} className={`control-focus inline-flex min-h-10 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${on ? 'border-control bg-control text-control-foreground hover:bg-control-hover' : 'border-surface bg-elevated text-app-secondary hover:bg-hover-surface hover:text-app-primary'}`}>{label}</button>
                );
              })}
              {activeFilters > 0 && (
                <button type="button" onClick={() => { resetFilters(); setSwipeIndex(0); }} className="control-focus inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-brand-text hover:bg-brand-500/10">
                  <X size={14} aria-hidden="true" />Poništi
                </button>
              )}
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
