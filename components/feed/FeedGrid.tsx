'use client';

import { listingsWord } from '@/lib/cars';
import { HeartHandshake } from 'lucide-react';
import { getTradeLabel } from '@/lib/trade';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import ListingPagination from '@/components/ListingPagination';
import { FarDivider } from '@/components/FarDivider';
import { ViewSwitch } from '@/components/feed/ViewSwitch';
import { LISTINGS_PER_PAGE } from '@/hooks/use-listing-pagination';
import type { FeedState } from '@/components/feed/use-feed-state';

/** Grid mode: listing cards, alternatives and pagination. */
export function FeedGrid({ feed }: { feed: FeedState }) {
  const { marketplaceReady, selectedCar, saved, isLoggedIn, toggleSave, activeOfferIds, openMessage, messagingId, viewMode, setSwipeIndex, preferences, filters, filteredCars, outsidePreferenceCars, grid, pagination, activeCarName, openOffer, showTrade } = feed;

  return (
    <>
        {viewMode === 'grid' && (
          <div className="app-container pt-3">
            <div className="min-w-0 flex-1">
              {!selectedCar && (
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                  <h1 className="text-base font-bold leading-snug text-app-primary sm:text-lg">Istraži automobile</h1>
                  <p className="mt-1 text-xs text-app-muted">{marketplaceReady ? `Pronađeno ${filteredCars.length} ${listingsWord(filteredCars.length)}` : 'Oglasi se učitavaju…'}</p>
                  </div>
                  <ViewSwitch />
                </div>
              )}

              {marketplaceReady && grid.smart.length > 0 && (
                <section aria-label="Predložene obostrane zamene" className="mb-6">
                  <div className="mb-3 flex items-center gap-2">
                    <HeartHandshake size={19} className="text-brand-text" aria-hidden="true" />
                    <div>
                      <h2 className="text-base font-bold text-app-primary">Predložene zamene za tebe</h2>
                      <p className="text-xs text-app-secondary">Oba vlasnika traže model koji drugi nudi. Ovo još nije potvrđen dogovor.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 desktop:grid-cols-4">
                    {grid.smart.map(car => (
                      <MarketplaceV13Card
                        key={car.id}
                        minimalHome
                        car={car}
                        fromCity={selectedCar?.city}
                        trade={showTrade ? getTradeLabel(selectedCar, car) : null}
                        favoriteModel={preferences.favoriteModels.some(key => key.toLocaleLowerCase('sr').trim() === `${car.brand}::${car.model}`.toLocaleLowerCase('sr').trim())}
                        onLike={listing => { void toggleSave(listing.id); }}
                        liked={saved.includes(car.id)}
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
                <div className="grid grid-cols-2 gap-2.5 pb-4 sm:gap-4 lg:grid-cols-3 desktop:grid-cols-4">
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
              <div id="listing-results" className="grid scroll-mt-24 grid-cols-2 gap-2.5 pb-4 sm:gap-4 lg:grid-cols-3 desktop:grid-cols-4">
            {pagination.items.map((car, index) => {
              const tl = showTrade ? getTradeLabel(selectedCar, car) : null;
              const globalIndex = (pagination.page - 1) * LISTINGS_PER_PAGE + index;
              const startsAlternatives = globalIndex === grid.alternativesStartIndex;
              const startsOutside = globalIndex === grid.outsideStartIndex;
              return (
                <div key={car.id} className="contents">
                  {globalIndex === grid.farStartIndex && filters.maxDistance != null && <FarDivider hasNear={globalIndex > 0 || grid.smart.some(car => feed.isNear?.(car))} km={filters.maxDistance} />}
                  {startsAlternatives && (
                    <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                      <p className="text-[14px] font-semibold text-app-primary">
                        {filteredCars.length === 0
                          ? 'Trenutno nema oglasa koji ispunjavaju sve tvoje kriterijume.'
                          : `Pronašli smo samo ${filteredCars.length} ${listingsWord(filteredCars.length)} po tvojim kriterijumima.`}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-app-secondary">
                        Ispod su drugi oglasi koji odgovaraju uslovima zamene za tvoj auto, poređani po istim pravilima.
                      </p>
                    </div>
                  )}
                  {startsOutside && (
                    <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
                      <p className="text-[14px] font-semibold text-app-primary">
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
                    fromCity={selectedCar?.city}
                    favoriteModel={preferences.favoriteModels.some(key => key.toLocaleLowerCase('sr').trim() === `${car.brand}::${car.model}`.toLocaleLowerCase('sr').trim())}
                    trade={tl}
                    onLike={listing => { void toggleSave(listing.id); }}
                    liked={saved.includes(car.id)}
                    onMessage={isLoggedIn ? (listing) => { void openMessage(listing); } : undefined}
                    messaging={messagingId === car.id}
                    onOffer={openOffer}
                    offerId={activeOfferIds.get(car.id)}
                  />
                </div>
              );
            })}
                <ListingPagination page={pagination.page} total={grid.cars.length} onChange={pagination.changePage} />
              </div>
            )}
            </div>
          </div>
        )}
    </>
  );
}
