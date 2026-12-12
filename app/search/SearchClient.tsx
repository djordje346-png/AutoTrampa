'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, MapPin, Gauge, Fuel, SlidersHorizontal, X, ArrowRight, HeartHandshake, ArrowLeftRight, TrendingUp, ArrowUp, ArrowDown } from 'lucide-react';
import { toast } from 'sonner';
import { carTitle, formatEuro, formatKm } from '@/lib/cars';
import { getTradeLabel } from '@/lib/trade';
import { fuelLabel, bodyLabel } from '@/lib/labels';
import { useGarage } from '@/hooks/use-garage';
import { useSaved } from '@/hooks/use-saved';
import { useSwipes } from '@/hooks/use-swipes';
import { useMatchLike } from '@/hooks/use-match-like';
import { useActiveOfferIds } from '@/hooks/use-offers';
import { useAuth } from '@/hooks/use-auth';
import { countActiveFilters, useSearchPrefs } from '@/hooks/use-search-prefs';
import { filterCars, getAlternativeCars } from '@/hooks/use-filtered-cars';
import { matchesCarPreferences, partitionByPreferences } from '@/lib/listing-ranking';
import { usePreferences } from '@/hooks/use-preferences';
import { useMarketplace } from '@/hooks/use-marketplace';
import { displayValue } from '@/lib/car-row';
import { BottomSheet } from '@/components/BottomSheet';
import { FilterSheetBody, FilterSidebar } from '@/components/FilterPanel';
import { TradeOfferSheet } from '@/components/TradeOfferSheet';
import TradeBadge from '@/components/TradeBadge';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import { useListingMessage } from '@/hooks/use-listing-message';
import ListingPagination from '@/components/ListingPagination';
import { LISTINGS_PER_PAGE, useListingPagination } from '@/hooks/use-listing-pagination';
import { Car } from '@/types';
import { requestPhoneAction } from '@/hooks/use-phone-gate';

export default function SearchClient() {
  const { selectedCar, mounted } = useGarage();
  const activeOfferIds = useActiveOfferIds(selectedCar?.id);
  const { openMessage, messagingId } = useListingMessage();
  const { cars: marketplaceCars, ready: marketplaceReady } = useMarketplace();
  const { save, isSaved } = useSaved();
  const { recordSwipe } = useSwipes();
  const { likeCar, isLiking } = useMatchLike(recordSwipe, save);
  const { isLoggedIn, userId, mounted: authReady, requireAuth } = useAuth();
  // Trade sorting and labelling need the user's own car; without one there is
  // no difference to compute.
  const showTrade = authReady && isLoggedIn && selectedCar !== null;
  const { filters, update: updateFilters, reset: resetFilters, filtersOpen, setFiltersOpen, mounted: filtersMounted } = useSearchPrefs();
  const { preferences, mounted: preferencesMounted } = usePreferences();
  const [offerCar, setOfferCar] = useState<Car | null>(null);
  const router = useRouter();

  /**
   * A stored "best trade" ordering must not survive signing out or emptying the
   * garage, so it falls back to price when there is nothing to compare against.
   */
  const effectiveSort = filters.sortBy === 'trade' && selectedCar === null ? 'price-asc' : filters.sortBy;

  // Same split as the feed: search filters first, then whether each result
  // suits the selected car's preferences. Misfits are listed last, labelled.
  const myCarForTrade = showTrade ? selectedCar : null;
  const searchResults = useMemo(
    () => filterCars(marketplaceCars, { ...filters, sortBy: effectiveSort }, selectedCar, preferences, selectedCar?.city ?? ''),
    [marketplaceCars, filters, effectiveSort, selectedCar, preferences],
  );
  const { matching: results, outside: outsideCars } = useMemo(
    () => partitionByPreferences(searchResults, myCarForTrade, preferences),
    [searchResults, myCarForTrade, preferences],
  );

  const hasFilters =
    filters.query.trim() !== '' || countActiveFilters(filters) > 0;
  const showAlternatives = hasFilters && results.length < LISTINGS_PER_PAGE;
  const alternativeCars = useMemo(
    () => showAlternatives
      ? getAlternativeCars(marketplaceCars, searchResults, { ...filters, sortBy: effectiveSort }, selectedCar, preferences, selectedCar?.city ?? '')
        .filter((car) => matchesCarPreferences(car, myCarForTrade, preferences))
      : [],
    [showAlternatives, marketplaceCars, searchResults, filters, effectiveSort, selectedCar, myCarForTrade, preferences],
  );
  const displayCars = useMemo(
    () => [...results, ...alternativeCars, ...outsideCars],
    [results, alternativeCars, outsideCars],
  );
  const alternativesStart = alternativeCars.length > 0 ? results.length : null;
  const outsideStart = outsideCars.length > 0 ? results.length + alternativeCars.length : null;

  const pagination = useListingPagination(displayCars, JSON.stringify([filters, selectedCar?.id, selectedCar?.price, selectedCar?.city, preferences.budget, preferences.noTopUp, preferences.radius, preferences.bodyPrefs, preferences.favoriteModels, preferences.prioritizeFavoriteModels, preferences.tradePreference, userId]), marketplaceReady && filtersMounted && mounted && preferencesMounted);

  function openOffer(car: Car) {
    const continueToOffer = () => requestPhoneAction(() => setOfferCar(car));
    if (!requireAuth('Prijavi se da pošalješ ponudu za zamenu', continueToOffer)) return;
    continueToOffer();
  }

  return (
    <div className="flex flex-col">
      <header className="app-page-header safe-top">
        <div className="app-container pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <h1 className="app-page-title text-app-primary">Pretraga</h1>
          {mounted && showTrade && selectedCar && (
            <Link
              href="/garage"
              className="flex items-center gap-1.5 text-xs text-app-muted hover:text-brand-text transition-colors"
            >
              <TrendingUp size={13} className="text-brand-text" />
              {selectedCar.brand} {selectedCar.model}
            </Link>
          )}
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-muted" />
          <input
            value={filters.query}
            onChange={e => updateFilters({ query: e.target.value })}
            placeholder="Marka, model, grad..."
            className="w-full bg-elevated border border-surface dark:border-surface rounded-xl pl-9 pr-9 py-2.5 text-sm text-app-primary dark:text-app-primary placeholder:text-app-muted focus:outline-none focus:border-brand-500 transition-colors"
          />
          {filters.query && (
            <button
              onClick={() => updateFilters({ query: '' })}
              aria-label="Obriši pretragu"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-app-muted hover:text-app-secondary dark:text-app-secondary transition-colors"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
          {isLoggedIn && (
            <button
              onClick={() => setFiltersOpen(true)}
              type="button"
              className="flex min-h-[36px] flex-shrink-0 items-center gap-1.5 rounded-full border border-surface bg-elevated px-3 text-[13px] font-semibold text-app-secondary transition-colors hover:border-brand-500/40 dark:border-surface lg:hidden"
            >
              <SlidersHorizontal size={12} />
              Filteri
              {countActiveFilters(filters) > 0 && (
                <span className="rounded-full bg-control px-1.5 text-[10px] font-bold text-control-foreground">
                  {countActiveFilters(filters)}
                </span>
              )}
            </button>
          )}

          <span className="flex-shrink-0 text-[13px] font-semibold text-app-muted">Sortiraj</span>
          {([
            ...(showTrade ? [{ key: 'trade', label: 'Najbolja zamena' }] as const : []),
            { key: 'price-asc', label: 'Cena', dir: 'up' },
            { key: 'price-desc', label: 'Cena', dir: 'down' },
            { key: 'year-desc', label: 'Najnovije' },
          ] as const).map((option) => {
            const { key, label } = option;
            const dir = 'dir' in option ? option.dir : null;
            const active = filters.sortBy === key || (filters.sortBy === 'trade' && !showTrade && key === 'price-asc');
            return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              aria-label={dir ? `Cena, ${dir === 'up' ? 'od najniže' : 'od najviše'}` : undefined}
              onClick={() => updateFilters({ sortBy: key })}
              className={`control-focus inline-flex min-h-[36px] flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold transition-colors ${
                active
                  ? 'bg-control text-control-foreground hover:bg-control-hover'
                  : 'text-app-secondary hover:bg-hover-surface hover:text-app-primary'
              }`}
            >
              {label}
              {dir === 'up' && <ArrowUp size={14} strokeWidth={2.4} aria-hidden="true" />}
              {dir === 'down' && <ArrowDown size={14} strokeWidth={2.4} aria-hidden="true" />}
            </button>
            );
          })}
        </div>
        </div>
      </header>

      <div className="app-container pt-4 pb-2 flex items-center justify-between">
        <p className="text-[13px] text-app-muted tabular-nums" aria-live="polite">
          {results.length === 0 ? 'Nema rezultata' : `${results.length} rezultata`}
        </p>
        {hasFilters && (
          <button
            onClick={() => resetFilters()}
            className="text-xs text-brand-text hover:text-brand-text transition-colors flex items-center gap-1"
          >
            <X size={12} />
            Očisti
          </button>
        )}
      </div>

      <div className="app-container flex flex-col gap-5 pt-3 lg:flex-row lg:items-start">
        {/* Filters are for signed-in users; browsing stays open to everyone. */}
        {isLoggedIn && (
          <FilterSidebar
            filters={filters}
            update={updateFilters}
            onReset={resetFilters}
            showTrade={showTrade}
            className="w-full lg:sticky lg:top-40 lg:w-64 lg:flex-shrink-0"
          />
        )}

        <div id="listing-results" className="grid min-w-0 flex-1 scroll-mt-24 grid-cols-1 gap-4 pb-4 sm:grid-cols-2 desktop:grid-cols-3 desktop:gap-5">
        {displayCars.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-elevated flex items-center justify-center mb-4">
              <Search size={28} className="text-app-muted" />
            </div>
            <p className="text-app-secondary dark:text-app-secondary font-medium">Nema pronađenih vozila</p>
            <p className="text-app-muted text-sm mt-1">Pokušaj sa drugim terminom</p>
          </div>
        ) : (
          pagination.items.map((car, index) => {
            const tl = showTrade ? getTradeLabel(selectedCar!, car) : null;
            const globalIndex = (pagination.page - 1) * LISTINGS_PER_PAGE + index;
            const startsAlternatives = globalIndex === alternativesStart;
            const startsOutside = globalIndex === outsideStart;
            return (
              <div key={car.id} className="contents">
                {startsAlternatives && (
                  <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                    <p className="text-[13px] font-semibold text-app-primary">
                      {results.length === 0
                        ? 'Trenutno nema vozila koja ispunjavaju sve tvoje kriterijume.'
                        : `Pronašli smo samo ${results.length} ${results.length === 1 ? 'oglas' : 'oglasa'} po tvojim kriterijumima.`}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-app-secondary">
                      Ispod su druga vozila koja odgovaraju preferencijama za tvoj auto, poređana po istim pravilima.
                    </p>
                  </div>
                )}
                {startsOutside && (
                  <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                    <p className="text-[13px] font-semibold text-app-primary">
                      Van preferencija{selectedCar ? ` za ${selectedCar.brand} ${selectedCar.model}` : ''}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-app-secondary">
                      Ovi oglasi odgovaraju pretrazi, ali ne i budžetu ili tipu zamene koji si podesio za ovaj auto.
                    </p>
                  </div>
                )}
                <MarketplaceV13Card
                  minimalHome
                  car={car}
                  favoriteModel={preferences.favoriteModels.some(key => key.toLocaleLowerCase('sr').trim() === `${car.brand}::${car.model}`.toLocaleLowerCase('sr').trim())}
                  trade={tl}
                  onLike={(listing) => { void likeCar(listing); }}
                  liking={isLiking(car.id)}
                  liked={isSaved(car.id)}
                  onMessage={isLoggedIn ? (listing) => { void openMessage(listing); } : undefined}
                  messaging={messagingId === car.id}
                  offerId={isLoggedIn ? activeOfferIds.get(car.id) : undefined}
                  onOffer={isLoggedIn ? (listing) => {
                    if (!selectedCar) {
                      toast.error('Prvo dodaj svoj auto u garažu.', {
                        action: { label: 'Garaža', onClick: () => router.push('/garage') },
                      });
                      return;
                    }
                    openOffer(listing);
                  } : undefined}
                />
              </div>
            );
          })
        )}
          <ListingPagination page={pagination.page} total={displayCars.length} onChange={pagination.changePage} />
        </div>
      </div>

      <BottomSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filteri"
        className="sm:max-w-lg"
      >
        <FilterSheetBody
          filters={filters}
          update={updateFilters}
          onReset={resetFilters}
          showTrade={showTrade}
        />
        <button
          onClick={() => setFiltersOpen(false)}
          className="mt-6 w-full rounded-xl bg-elevated py-3 text-sm font-semibold text-app-primary dark:text-app-primary transition-colors hover:bg-hover-surface"
        >
          Prikaži {results.length} {results.length === 1 ? 'oglas' : 'oglasa'}
        </button>
      </BottomSheet>

      <TradeOfferSheet car={offerCar} myCar={selectedCar} onClose={() => setOfferCar(null)} />
    </div>
  );
}
