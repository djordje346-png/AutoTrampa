'use client';

import { isActiveCar } from '@/hooks/use-garage';
import { ChevronDown, Check, Plus } from 'lucide-react';
import { formatEuro, formatYear } from '@/lib/cars';
import { displayValue } from '@/lib/car-row';
import type { FeedState } from '@/components/feed/use-feed-state';
import { TRADE_FILTERS } from '@/components/feed/feed-constants';
import { brandLabel, modelLabel } from '@/lib/car-brands';

/** Sticky header: selected garage car, view switch and the trade filter bar. */
export function FeedHeader({ feed }: { feed: FeedState }) {
  const { cars, selectedCar, selectedId, selectCar, mounted, selectorOpen, setSelectorOpen, viewMode, preferences, setTradeDirection, selectorRef, handleAddListing, showTrade } = feed;

  return (
    <>
        {/* Header */}
        <div hidden={viewMode === 'swipe' || Boolean(selectedCar)} className="app-page-header safe-top lg:static lg:border-0 lg:bg-transparent lg:shadow-none">
          <header className="app-container hidden py-3 lg:block">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                {/* Tvoje Vozilo dropdown */}
                {showTrade && cars.length === 0 ? (
                  <button
                    onClick={handleAddListing}
                    className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-brand-500/30 bg-brand-500/10 px-3 py-2 text-xs font-semibold text-brand-text transition-all hover:bg-brand-500/15"
                    aria-label="Dodaj auto u svoju garažu"
                  >
                    <Plus size={15} />
                    Dodaj auto
                  </button>
                ) : showTrade && (
                <div className={`relative min-w-0 max-w-[calc(100%-5.5rem)] shrink-0 ${viewMode === 'grid' ? 'lg:hidden' : ''}`} ref={selectorRef}>
                  <button
                    onClick={() => setSelectorOpen(p => !p)}
                    className="flex max-w-full min-w-0 items-center gap-2 bg-elevated hover:bg-hover-surface rounded-xl pl-2 pr-2.5 py-1.5 transition-all duration-200 border border-surface dark:border-surface"
                    aria-label="Izaberi vozilo"
                  >
                    {mounted && selectedCar ? (
                      <>
                        <div className="w-7 h-7 rounded-lg overflow-hidden flex-shrink-0 bg-hover-surface">
                          {selectedCar.image && (
                            <img src={selectedCar.image} alt={selectedCar.model} className="w-full h-full object-cover" />
                          )}
                        </div>
                        <div className="text-left min-w-0 max-w-[120px]">
                          <p className="text-[8px] text-app-muted font-medium uppercase tracking-widest leading-none mb-0.5">Moj auto</p>
                          <p className="text-[11px] font-bold text-app-primary dark:text-app-primary truncate leading-tight">
                            {brandLabel(selectedCar.brand)} {modelLabel(selectedCar.model)}
                          </p>
                        </div>
                        <ChevronDown size={14} className={`shrink-0 text-app-muted transition-transform duration-200 ${selectorOpen ? 'rotate-180' : ''}`} />
                      </>
                    ) : (
                      <>
                        <div className="w-7 h-7 rounded-lg bg-hover-surface animate-pulse" />
                        <div className="h-3 w-14 bg-hover-surface rounded animate-pulse" />
                      </>
                    )}
                  </button>

                  {selectorOpen && mounted && selectedCar && (
                    <div className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] bg-card-surface dark:bg-card-surface border border-surface dark:border-surface rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50">
                      <div className="px-4 py-3 border-b border-surface dark:border-surface">
                        <p className="text-xs font-bold text-app-primary dark:text-app-primary">Moja vozila</p>
                        <p className="text-[10px] text-app-muted mt-0.5">Izaberi vozilo za trampu</p>
                      </div>
                      <div className="max-h-64 overflow-y-auto p-2 space-y-1">
                        {cars.filter(isActiveCar).map(car => {
                          const isActive = car.id === selectedId;
                          return (
                            <button
                              key={car.id}
                              onClick={() => { selectCar(car.id); setSelectorOpen(false); }}
                              className={`w-full flex items-center gap-2.5 rounded-xl p-2 transition-all duration-150 text-left ${
                                isActive ? 'bg-brand-500/10' : 'hover:bg-hover-surface'
                              }`}
                            >
                              <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-hover-surface">
                                {car.image && <img src={car.image} alt={car.model} className="w-full h-full object-cover" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-app-primary dark:text-app-primary truncate">{[car.brand, car.model, displayValue(car.generation)].filter(Boolean).join(' ')}</p>
                                <p className="text-[10px] text-app-muted dark:text-app-secondary">{formatYear(car.year)} · {formatEuro(car.price)}</p>
                              </div>
                              {isActive && (
                                <div className="w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center flex-shrink-0">
                                  <Check size={12} className="text-white" strokeWidth={3} />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className="border-t border-surface dark:border-surface p-2">
                        <button
                          onClick={() => { setSelectorOpen(false); handleAddListing(); }}
                          className="w-full flex items-center justify-center gap-2 text-brand-text text-xs font-semibold rounded-xl py-2.5 border border-dashed border-surface dark:border-surface hover:bg-hover-surface transition-all"
                        >
                          <Plus size={15} />
                          Dodaj vozilo
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                )}
              </div>
            </div>
          </header>

          {/* Trade direction: edits the selected car's preference, not a search filter. */}
          {viewMode === 'swipe' && showTrade && (
          <div className="border-t border-surface dark:border-surface/50">
            <div className="app-container flex items-center gap-1.5 py-2 overflow-x-auto scrollbar-hide">
              {TRADE_FILTERS.map(({ key, label }) => (
                <button
                  key={key}
                  aria-pressed={preferences.tradePreference === key}
                  disabled={!showTrade && key !== 'all'}
                  title={!showTrade && key !== 'all' ? 'Dodaj svoj auto da koristiš filtere doplate' : undefined}
                  onClick={() => { void setTradeDirection(key); }}
                  className={`control-focus flex-shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
                    preferences.tradePreference === key
                      ? 'border-control bg-control text-control-foreground hover:bg-control-hover'
                      : 'border-surface bg-elevated text-app-secondary hover:bg-hover-surface hover:border-control/40 hover:text-app-primary'
                  }`}
                >
                  {label}
                </button>
              ))}

            </div>
          </div>
          )}
        </div>
    </>
  );
}
