'use client';

import { HeartHandshake } from 'lucide-react';
import { getTradeLabel } from '@/lib/trade';
import { DesktopFeedSidebar } from '@/components/DesktopFeedSidebar';
import { MobilePreferences } from '@/components/MobilePreferences';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import ListingPagination from '@/components/ListingPagination';
import { LISTINGS_PER_PAGE } from '@/hooks/use-listing-pagination';
import type { FeedState } from '@/components/feed/use-feed-state';
import { TRADE_FILTERS } from '@/components/feed/feed-constants';

/** Grid mode: listing cards, alternatives and pagination. */
export function FeedGrid({ feed }: { feed: FeedState }) {
  const { marketplaceReady, cars, selectedCar, selectedId, selectCar, canAddCar, saved, isLoggedIn, likedCarIds, likeCar, isLiking, activeOfferIds, openMessage, messagingId, viewMode, setSwipeIndex, preferences, filters, updateFilters, resetFilters, filteredCars, outsidePreferenceCars, alternativesStartIndex, outsideStartIndex, smartSwapCars, displayCars, pagination, setTradeDirection, activeCarName, openOffer, handleAddListing, showTrade } = feed;

  return (
    <>
        {viewMode === 'grid' && (
          <div className="app-container flex flex-col gap-5 pt-3 lg:flex-row lg:items-start desktop:flex-col desktop:items-stretch">
            {isLoggedIn && (
              <DesktopFeedSidebar
                cars={cars}
                selectedCar={selectedCar}
                selectedId={selectedId}
                selectCar={selectCar}
                canAddCar={canAddCar}
                onAddCar={handleAddListing}
                filters={filters}
                updateFilters={updateFilters}
                onTradeChange={(trade) => { void setTradeDirection(trade); }}
                tradeValue={preferences.tradePreference}
                onResetFilters={resetFilters}
                tradeOptions={TRADE_FILTERS}
                showTrade={showTrade}
              />
            )}

            <div className="min-w-0 flex-1">
              <div className="mb-3 min-w-0">
                <div className={`flex min-w-0 items-start justify-between gap-3 ${isLoggedIn && selectedCar ? 'desktop:hidden' : ''}`}>
                  <div className="min-w-0 flex-1">
                    <h1 className="text-base font-bold leading-snug text-app-primary dark:text-app-primary sm:text-lg">
                      {activeCarName ? `Zamene za ${activeCarName}` : 'Istraži automobile'}
                    </h1>
                  </div>
                  {/* Preferences belong to the car named in the title. */}
                  {selectedCar && <span className="-mr-2 -mt-1 shrink-0 desktop:hidden"><MobilePreferences key={selectedCar.id} hasGarageCar compactTrigger /></span>}

                </div>
                <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-app-muted">
                  <span>{marketplaceReady
                    ? `Pronađeno ${filteredCars.length} ${filteredCars.length === 1 ? 'oglas' : 'oglasa'}${outsidePreferenceCars.length > 0 ? ` · još ${outsidePreferenceCars.length} van tvojih uslova` : ''}`
                    : 'Oglasi se učitavaju…'}</span>
                  {selectedCar && (
                    <>
                      <span className="hidden text-app-muted/60 sm:inline" aria-hidden="true">·</span>
                      <span className="basis-full sm:basis-auto">Prikazane doplate su procenjene prema vrednosti tvog vozila.</span>
                    </>
                  )}
                </div>
              </div>

              {marketplaceReady && smartSwapCars.length > 0 && (
                <section aria-label="Predložene obostrane zamene" className="mb-6">
                  <div className="mb-3 flex items-center gap-2">
                    <HeartHandshake size={19} className="text-brand-text" aria-hidden="true" />
                    <div>
                      <h2 className="text-base font-bold text-app-primary">Predložene zamene za tebe</h2>
                      <p className="text-xs text-app-secondary">Oba vlasnika traže model koji drugi nudi. Ovo još nije potvrđen dogovor.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 desktop:grid-cols-3 desktop:gap-5">
                    {smartSwapCars.map(car => (
                      <MarketplaceV13Card
                        key={car.id}
                        minimalHome
                        car={car}
                        trade={showTrade ? getTradeLabel(selectedCar, car) : null}
                        favoriteModel={preferences.favoriteModels.some(key => key.toLocaleLowerCase('sr').trim() === `${car.brand}::${car.model}`.toLocaleLowerCase('sr').trim())}
                        onLike={listing => { void likeCar(listing); }}
                        liking={isLiking(car.id)}
                        liked={saved.includes(car.id) || likedCarIds.has(car.id)}
                        onMessage={isLoggedIn ? listing => { void openMessage(listing); } : undefined}
                        messaging={messagingId === car.id}
                        onOffer={openOffer}
                        offerId={activeOfferIds.get(car.id)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {!marketplaceReady && (
                /* Placeholder cards while the first request is in flight: real
                   listings arrive after the demo seed and sort to the front, so
                   without this the grid visibly jumps under the reader. */
                <div className="grid grid-cols-1 gap-4 pb-4 sm:grid-cols-2 lg:gap-5 desktop:grid-cols-3 desktop:gap-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex h-full min-w-0 animate-pulse flex-col overflow-hidden rounded-2xl border border-surface bg-card-surface dark:border-surface dark:bg-card-surface"
                    >
                      <div className="aspect-[16/9] w-full bg-hover-surface" />
                      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4 desktop:px-4 desktop:py-3">
                        <div className="h-5 w-3/4 rounded bg-hover-surface" />
                        <div className="h-3 w-1/2 rounded bg-hover-surface" />
                        <div className="mt-1 h-3 w-2/3 rounded bg-hover-surface" />
                        <div className="mt-auto flex items-center justify-between gap-2 pt-3 desktop:pt-2.5">
                          <div className="h-5 w-20 rounded bg-hover-surface" />
                          <div className="h-5 w-24 rounded-full bg-hover-surface" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            {marketplaceReady && (
              <div id="listing-results" className="grid scroll-mt-24 grid-cols-1 gap-4 pb-4 sm:grid-cols-2 desktop:grid-cols-3 desktop:gap-5">
            {pagination.items.map((car, index) => {
              const tl = showTrade ? getTradeLabel(selectedCar, car) : null;
              const globalIndex = (pagination.page - 1) * LISTINGS_PER_PAGE + index;
              const startsAlternatives = globalIndex === alternativesStartIndex;
              const startsOutside = globalIndex === outsideStartIndex;
              return (
                <div key={car.id} className="contents">
                  {startsAlternatives && (
                    <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                      <p className="text-[13px] font-semibold text-app-primary">
                        {filteredCars.length === 0
                          ? 'Trenutno nema vozila koja ispunjavaju sve tvoje kriterijume.'
                          : `Pronašli smo samo ${filteredCars.length} ${filteredCars.length === 1 ? 'oglas' : 'oglasa'} po tvojim kriterijumima.`}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-app-secondary">
                        Ispod su druga vozila koja odgovaraju uslovima zamene za tvoj auto, poređana po istim pravilima.
                      </p>
                    </div>
                  )}
                  {startsOutside && (
                    <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                      <p className="text-[13px] font-semibold text-app-primary">
                        Van tvojih uslova{activeCarName ? ` za ${activeCarName}` : ''}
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
                    liked={saved.includes(car.id) || likedCarIds.has(car.id)}
                    onMessage={isLoggedIn ? (listing) => { void openMessage(listing); } : undefined}
                    messaging={messagingId === car.id}
                    onOffer={openOffer}
                    offerId={activeOfferIds.get(car.id)}
                  />
                </div>
              );
            })}
                <ListingPagination page={pagination.page} total={displayCars.length} onChange={pagination.changePage} />
              </div>
            )}
            </div>
          </div>
        )}
    </>
  );
}
