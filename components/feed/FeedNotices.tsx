'use client';

import { SlidersHorizontal } from 'lucide-react';
import { FeedToolbar } from '@/components/feed/FeedToolbar';
import { FeedSearch } from '@/components/feed/FeedSearch';
import type { FeedState } from '@/components/feed/use-feed-state';

/** Prompts above the grid: smart swaps, add-your-car, sign-in and no-results states. */
export function FeedNotices({ feed }: { feed: FeedState }) {
  const { marketplaceReady, cars, selectedCar, isLoggedIn, authReady, requireAuth, viewMode, setSwipeIndex, outsidePreferenceCars, resetFilters, filteredCars, alternativeCars, handleAddListing } = feed;

  return (
    <>
        {viewMode === 'grid' && authReady && isLoggedIn && (
          selectedCar ? <FeedToolbar feed={feed} /> : (
            <section className="app-container mt-3 flex flex-wrap gap-2" aria-label="Filteri"><FeedSearch feed={feed} /></section>
          )
        )}

        {viewMode === 'grid' && authReady && isLoggedIn && cars.length === 0 && (
          <div className="app-container mt-3 flex flex-col gap-2 rounded-2xl border border-brand-500/30 bg-brand-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-brand-text">Dodaj svoj auto da vidiš doplatu</p>
              <p className="mt-0.5 text-xs text-app-secondary dark:text-app-secondary">
                Doplata je razlika u vrednosti između tvog i tuđeg auta. Bez auta u garaži nemamo sa čime da je
                uporedimo, pa je trenutno ne prikazujemo.
              </p>
            </div>
            <button
              onClick={handleAddListing}
              className="btn-primary text-[14px] flex-shrink-0"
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
              className="btn-primary text-[14px] flex-shrink-0"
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
            <p className="text-app-secondary dark:text-app-secondary font-semibold text-sm">Nema oglasa po ovom filteru</p>
            <button onClick={() => { resetFilters(); setSwipeIndex(0); }} className="mt-2 text-brand-text text-xs font-semibold">Poništi filtere</button>
          </div>
        )}
    </>
  );
}
