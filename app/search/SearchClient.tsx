'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, MapPin, Gauge, Fuel, ChevronDown, X, ArrowRight, HeartHandshake, ArrowLeftRight, TrendingUp, ArrowUp, ArrowDown } from 'lucide-react';
import { toast } from 'sonner';
import { carTitle, formatEuro, formatKm } from '@/lib/cars';
import { getTradeLabel } from '@/lib/trade';
import { guestCarStore } from '@/lib/guest-car';
import { usePersistentStore } from '@/lib/persistent-store';
import { fuelLabel, bodyLabel } from '@/lib/labels';
import { useGarage } from '@/hooks/use-garage';
import { useSaved } from '@/hooks/use-saved';
import { useSwipes } from '@/hooks/use-swipes';
import { useMatchLike } from '@/hooks/use-match-like';
import { useActiveOfferIds } from '@/hooks/use-offers';
import { useAuth } from '@/hooks/use-auth';
import { countActiveFilters, useSearchPrefs } from '@/hooks/use-search-prefs';
import { filterCars, getAlternativeCars } from '@/hooks/use-filtered-cars';
import { matchesCarPreferences, partitionByPreferences, realFirst } from '@/lib/listing-ranking';
import { usePreferences } from '@/hooks/use-preferences';
import { useMarketplace } from '@/hooks/use-marketplace';
import { displayValue } from '@/lib/car-row';
import { BottomSheet } from '@/components/BottomSheet';
import SearchPanel from '@/components/SearchPanel';
import { FilterSheetBody, FilterSidebar } from '@/components/FilterPanel';
import { TradeOfferSheet } from '@/components/TradeOfferSheet';
import TradeBadge from '@/components/TradeBadge';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import { useListingMessage } from '@/hooks/use-listing-message';
import ListingPagination from '@/components/ListingPagination';
import { LISTINGS_PER_PAGE, useListingPagination } from '@/hooks/use-listing-pagination';
import { Car } from '@/types';
import { requestPhoneAction } from '@/hooks/use-phone-gate';
import { brandLabel, modelLabel } from '@/lib/car-brands';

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
  // Without a garage car, the car typed on "Šta mogu da dobijem" still gives
  // every result its gap (labels only; trade sorting stays with real cars).
  const [guestCar] = usePersistentStore(guestCarStore);
  const badgeCar = showTrade ? selectedCar : (authReady && !selectedCar && guestCar ? guestCar : null);
  const { filters, update: updateFilters, reset: resetFilters, filtersOpen, setFiltersOpen, mounted: filtersMounted } = useSearchPrefs();
  const { preferences, mounted: preferencesMounted } = usePreferences();
  const [offerCar, setOfferCar] = useState<Car | null>(null);
  const router = useRouter();
  const [panelOpen, setPanelOpen] = useState(false);

  /**
   * A stored "best trade" ordering must not survive signing out or emptying the
   * garage, so it falls back to price when there is nothing to compare against.
   */
  const effectiveSort = filters.sortBy === 'trade' && selectedCar === null ? 'newest' : filters.sortBy;
  // A visitor with only a described car can still ask for the closest swaps first.
  const guestTradeSort = filters.sortBy === 'trade' && selectedCar === null && badgeCar !== null;

  // Same split as the feed: search filters first, then whether each result
  // suits the selected car's preferences. Misfits are listed last, labelled.
  const myCarForTrade = showTrade ? selectedCar : null;
  const searchResults = useMemo(() => {
    const list = filterCars(marketplaceCars, { ...filters, sortBy: effectiveSort }, selectedCar, preferences, selectedCar?.city ?? '');
    if (!guestTradeSort || !badgeCar) return list;
    return realFirst([...list].sort((a, b) => Math.abs(a.price - badgeCar.price) - Math.abs(b.price - badgeCar.price)));
  }, [marketplaceCars, filters, effectiveSort, selectedCar, preferences, guestTradeSort, badgeCar]);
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
              {brandLabel(selectedCar.brand)} {modelLabel(selectedCar.model)}
            </Link>
          )}
        </div>

        <div className="relative hidden lg:block">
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

        <div className="flex items-center gap-2 lg:mt-3">
          <button
            type="button"
            onClick={() => setPanelOpen(open => !open)}
            aria-expanded={panelOpen}
            aria-controls="search-panel"
            className="control-focus flex min-h-[44px] min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-surface bg-elevated px-2.5 text-[13px] font-semibold text-app-primary lg:hidden"
          >
            <Search size={16} className="shrink-0 text-brand-text" aria-hidden="true" />
            <span className="truncate">Pretraga i filteri</span>
            {countActiveFilters(filters, true) > 0 && (
              <span className="rounded-full bg-control px-1.5 text-[11px] font-bold text-control-foreground">{countActiveFilters(filters, true)}</span>
            )}
            <ChevronDown size={16} className={`ml-auto hidden shrink-0 text-app-muted transition-transform min-[380px]:block ${panelOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>

          <label className="ml-auto flex min-w-0 flex-shrink-0 items-center gap-2 text-[13px] font-semibold text-app-secondary">
            <span className="sr-only lg:not-sr-only">Sortiraj</span>
            <select
              value={filters.sortBy === 'trade' && !badgeCar ? 'newest' : filters.sortBy}
              onChange={(e) => updateFilters({ sortBy: e.target.value as typeof filters.sortBy })}
              className="control-focus min-h-[44px] w-[124px] rounded-lg lg:min-h-[40px] lg:w-auto border border-surface bg-elevated px-2.5 text-[14px] font-semibold text-app-primary"
            >
              {badgeCar && <option value="trade">Najbliže</option>}
              <option value="newest">Najnoviji</option>
              <option value="price-asc">Najjeftiniji</option>
              <option value="price-desc">Najskuplji</option>
              <option value="year-desc">Mlađi auto</option>
            </select>
          </label>
        </div>
        {panelOpen && (
          <SearchPanel
            id="search-panel"
            className="mt-2 lg:hidden"
            filters={filters}
            update={updateFilters}
            count={results.length}
            askForCar={authReady && !badgeCar && !showTrade}
            onAllFilters={() => { setPanelOpen(false); setFiltersOpen(true); }}
            onClose={() => setPanelOpen(false)}
          />
        )}
        </div>
      </header>

      {/* The gap is the product: without a car to compare against, ask for one. */}
      {authReady && !showTrade && (
        <div className="app-container pt-4">
          {badgeCar ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-app-secondary">
              <ArrowLeftRight size={15} className="text-brand-text" aria-hidden="true" />
              Doplata je računata za <strong className="font-semibold text-app-primary">{brandLabel(badgeCar.brand)} {modelLabel(badgeCar.model)} · {formatEuro(badgeCar.price)}</strong>
              <Link href="/zamena" className="font-semibold text-brand-text hover:underline">Izmeni</Link>
            </p>
          ) : (
            <Link href="/zamena" className="control-focus flex items-center justify-between gap-3 rounded-2xl border border-surface bg-card-surface px-4 py-3 hover:bg-hover-surface">
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-app-primary">Vidi doplatu za svaki oglas</span>
                <span className="block text-[13px] text-app-secondary">Upiši svoj auto i otprilike koliko vredi. Bez naloga.</span>
              </span>
              <span className="btn-primary inline-flex min-h-[40px] shrink-0 items-center px-4 text-sm">Upiši auto</span>
            </Link>
          )}
        </div>
      )}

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
        {/* Filters are open to everyone; trade-only filters need a car of your own. */}
        {(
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
            const tl = badgeCar ? getTradeLabel(badgeCar, car) : null;
            const globalIndex = (pagination.page - 1) * LISTINGS_PER_PAGE + index;
            const startsAlternatives = globalIndex === alternativesStart;
            const startsOutside = globalIndex === outsideStart;
            return (
              <div key={car.id} className="contents">
                {startsAlternatives && (
                  <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                    <p className="text-[13px] font-semibold text-app-primary">
                      {results.length === 0
                        ? (filters.query ? `Nema rezultata za „${filters.query}“.` : 'Trenutno nema vozila koja ispunjavaju sve tvoje kriterijume.')
                        : `Pronašli smo samo ${results.length} ${results.length === 1 ? 'oglas' : 'oglasa'} po tvojim kriterijumima.`}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-app-secondary">
                      {selectedCar ? 'Ispod su druga vozila koja odgovaraju uslovima zamene za tvoj auto, poređana po istim pravilima.' : 'Ispod su najnoviji oglasi.'}
                    </p>
                  </div>
                )}
                {startsOutside && (
                  <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                    <p className="text-[13px] font-semibold text-app-primary">
                      Van tvojih uslova{selectedCar ? ` za ${brandLabel(selectedCar.brand)} ${modelLabel(selectedCar.model)}` : ''}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-app-secondary">
                      Ovi oglasi odgovaraju pretrazi, ali ne i doplati koju si podesio za ovaj auto.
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
