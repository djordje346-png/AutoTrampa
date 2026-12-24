'use client';

import { useState } from 'react';

import Link from 'next/link';
import { Heart, HeartHandshake, Sparkles, Compass, ArrowLeft, ChevronRight, X, CircleCheck as CheckCircle, MapPin, Gauge, CalendarDays, Settings2, Flame, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { MobilePreferences } from '@/components/MobilePreferences';
import { countActiveFilters } from '@/hooks/use-search-prefs';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import { carTitle, formatEuro, formatKm, formatYear } from '@/lib/cars';
import { transmissionLabel } from '@/lib/labels';
import { carSubtitle } from '@/lib/car-row';
import { toast } from 'sonner';
import TradeBadge from '@/components/TradeBadge';
import type { FeedState } from '@/components/feed/use-feed-state';

/** Mobile swipe mode: card stack, drag gestures and like/skip actions. */
export function FeedSwipeView({ feed }: { feed: FeedState }) {
  const { cars, saved, likedCarIds, resetPasses, viewMode, unreadMatches, swipeIndex, setSwipeIndex, filters, updateFilters, resetFilters, setFiltersOpen, dragX, setDragX, isAnimating, setIsAnimating, showSwipeHint, setSessionReviewedIds, setReplaySkippedIds, dragStart, activeFilters, handleSwipeLike, handleSwipeSkip, handlePointerDown, handlePointerMove, handlePointerUp, exitSwipeMode, swipeEligibleCars, swipeCars, swipeCar, swipeIsAlternative, swipeIsSmartSwap, smartSwapsSettled, noSwipeResults, swipeTl, selectedCar, outsidePreferenceCars } = feed;
  const [termsOpen, setTermsOpen] = useState(false);
  // Filters can be cleared here; swap terms are the other thing that can empty the deck.
  const blockedByTerms = noSwipeResults && countActiveFilters(filters, true) === 0 && outsidePreferenceCars.length > 0 && selectedCar !== null;

  return (
    <>
        {/* Outside the swipe layer, so the sheet sits above the bottom navigation. */}
        {termsOpen && selectedCar && (
          <MobilePreferences key={selectedCar.id} hasGarageCar autoOpen hideTrigger onDismiss={() => setTermsOpen(false)} />
        )}
        {viewMode === 'swipe' && (
          <div className="app-swipe-view fixed inset-x-0 bg-app dark:bg-app flex flex-col" aria-label="Svajp oglasi">
            {/* Swipe header */}
            <div className="relative flex items-center justify-between px-4 py-3 border-b border-surface dark:border-surface lg:px-8">
              <button
                onClick={exitSwipeMode}
                className="hidden h-10 items-center gap-2 rounded-xl border border-surface bg-elevated px-4 text-app-secondary transition-colors hover:bg-hover-surface hover:text-app-primary lg:inline-flex dark:border-surface"
                aria-label="Nazad na oglase"
              >
                <ArrowLeft size={17} />
                <span className="text-sm font-semibold">Nazad na oglase</span>
              </button>
              <div className="flex items-center gap-2 lg:absolute lg:left-1/2 lg:-translate-x-1/2">
                <Flame size={18} className="text-brand-text" />
                <h1 className="text-sm font-bold text-app-primary dark:text-app-primary">Svajp</h1>
              </div>
              <button
                onClick={() => { updateFilters({ query: '' }); setFiltersOpen(true); }}
                className="flex min-h-[44px] items-center gap-2 rounded-xl bg-elevated px-3 text-xs font-semibold text-app-secondary hover:bg-hover-surface"
                aria-label={`Filteri${activeFilters > 0 ? ` (${activeFilters} aktivnih)` : ''}`}
              >
                <SlidersHorizontal size={16} />Filteri
                {activeFilters > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1.5 text-[10px] font-bold text-on-accent">{activeFilters}</span>
                )}
              </button>
            </div>

            {unreadMatches.length > 0 && <Link href={`/messages?conversation=${unreadMatches[0].id}`} className="mx-4 mt-3 flex shrink-0 items-center justify-between gap-3 rounded-xl border border-control/30 bg-control/10 px-3 py-3 text-sm font-semibold text-app-primary">
              <span className="flex items-center gap-2"><HeartHandshake size={18} className="text-brand-text" />{unreadMatches.length === 1 ? 'Novo poklapanje!' : `${unreadMatches.length} novih poklapanja`}</span><span className="text-xs">Pogledaj →</span>
            </Link>}
            {/* Scroll on short phones rather than hiding the actions behind navigation. */}
            <div className="app-swipe-content min-h-0 flex-1 flex flex-col items-center px-4 py-4 overflow-y-auto lg:justify-center lg:overflow-hidden lg:py-3">
              {!smartSwapsSettled ? (
                // Best matches lead the deck, so wait for them instead of
                // reordering the cards once they arrive.
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16" role="status" aria-label="Tražim najbolje kombinacije">
                  <span className="h-8 w-8 animate-spin rounded-full border-2 border-surface border-t-brand-500" />
                  <p className="text-xs text-app-muted">Tražim najbolje kombinacije…</p>
                </div>
              ) : swipeIndex < swipeCars.length && swipeCar ? (
                <>
                  {/* Compact progress bar replaces the long row of dots. */}
                  <div
                    className="mb-4 h-1 w-full max-w-sm overflow-hidden rounded-full bg-elevated lg:mb-3 lg:max-w-2xl"
                    role="progressbar"
                    aria-label="Pregledani oglasi"
                    aria-valuemin={0}
                    aria-valuemax={swipeCars.length}
                    aria-valuenow={swipeIndex + 1}
                  >
                    <div
                      className="h-full rounded-full bg-brand-500 transition-[width] duration-300"
                      style={{ width: `${((swipeIndex + 1) / swipeCars.length) * 100}%` }}
                    />
                  </div>

                  {/* Past the filtered deck: say so, so it never looks like the filters stopped working. */}
                  {swipeIsAlternative && (
                    <div className="mb-3 flex w-full max-w-sm items-start gap-2.5 rounded-xl border border-surface bg-elevated px-3 py-2.5 lg:max-w-2xl" role="status">
                      <Compass size={16} className="mt-0.5 shrink-0 text-tone-info" aria-hidden="true" />
                      <p className="text-xs leading-relaxed text-app-secondary">
                        <span className="font-semibold text-app-primary">Van tvojih filtera, ali u skladu sa uslovima zamene za ovaj auto.</span>{' '}
                        Oglasi koji odgovaraju filterima su pregledani.
                      </p>
                    </div>
                  )}

                  {/* Card stack */}
                  <div className="app-swipe-card relative w-full max-w-sm lg:max-w-2xl">
                    {/* Next card peeking behind */}
                    {swipeCars[swipeIndex + 1] && (
                      <div className="absolute inset-0 overflow-hidden rounded-lg border border-surface bg-card-surface shadow-lg dark:border-surface dark:bg-card-surface" style={{ transform: 'translateY(10px) scale(0.95)', opacity: 0.5 }}>
                        <div className="relative aspect-[4/3] w-full sm:aspect-[16/10]">
                          <img src={swipeCars[swipeIndex + 1].image} alt="" className="w-full h-full object-cover opacity-60" draggable={false} />
                        </div>
                      </div>
                    )}

                    {/* Active card */}
                    <div
                      className="listing-card listing-card-minimal group/card relative w-full overflow-hidden rounded-lg border border-surface bg-card-surface shadow-xl select-none touch-pan-y dark:border-surface lg:max-w-2xl lg:touch-none"
                      style={{
                        transform: `translateX(${dragX}px) rotate(${dragX * 0.08}deg)`,
                        transition: isAnimating ? 'transform 0.3s ease-out, opacity 0.3s ease-out' : 'none',
                        opacity: isAnimating ? 0 : 1,
                        zIndex: 10,
                      }}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={() => { dragStart.current = null; setDragX(0); }}
                    >
                      {/* Image */}
                      <div className="relative aspect-[4/3] w-full sm:aspect-[16/10]">
                        <img src={swipeCar.image} alt={`${brandLabel(swipeCar.brand)} ${modelLabel(swipeCar.model)}`} className="w-full h-full object-cover pointer-events-none" draggable={false} />
                        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/35 pointer-events-none" />

                        {!swipeCar.ownerId && <span className="pointer-events-none absolute bottom-3 left-3 text-[10px] font-bold uppercase tracking-wide text-white drop-shadow">Demo</span>}
                        {swipeIsSmartSwap && (
                          <span className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1 rounded bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                            <Sparkles size={12} aria-hidden="true" />Dobro se poklapa
                          </span>
                        )}

                        {showSwipeHint && (
                          <div className="pointer-events-none absolute inset-x-3 bottom-10 flex justify-between gap-3">
                            <span className="rounded bg-card-surface px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-tone-negative">← Preskoči</span>
                            <span className="rounded bg-card-surface px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-tone-positive">Sviđa mi se →</span>
                          </div>
                        )}

                        {/* LIKE badge */}
                        <div
                          className="absolute top-8 left-6 -rotate-12 border-4 border-tone-positive text-tone-positive font-black text-3xl px-4 py-1.5 rounded-xl pointer-events-none"
                          style={{ opacity: Math.max(0, Math.min(1, dragX / 100)) }}
                        >
                          SVIĐA MI SE
                        </div>

                        {/* SKIP badge */}
                        <div
                          className="absolute top-8 right-6 rotate-12 border-4 border-tone-negative text-tone-negative font-black text-3xl px-4 py-1.5 rounded-xl pointer-events-none"
                          style={{ opacity: Math.max(0, Math.min(1, -dragX / 100)) }}
                        >
                          PRESKOČI
                        </div>

                        {/* Trade label */}
                        {swipeTl && (
                          <TradeBadge trade={swipeTl} variant="photo" className="absolute left-3 top-3 !max-w-[calc(100%-24px)]" />
                        )}
                      </div>

                      {/* Same information hierarchy as the main feed; swipe controls remain below the card. */}
                      <div className="relative flex min-w-0 flex-col px-4 pb-4 pt-3.5 sm:px-[18px] sm:pb-[18px]">
                        <h2 title={carTitle(swipeCar)} className="truncate font-heading text-[19px] font-bold leading-[1.3] tracking-tight text-app-primary sm:text-[20px]">
                          {brandLabel(swipeCar.brand)} {modelLabel(swipeCar.model)}
                        </h2>
                        {carSubtitle(swipeCar) && (
                          <p className="mt-1 truncate text-[12px] leading-[1.5] text-app-secondary">{carSubtitle(swipeCar)}</p>
                        )}
                        <div className="mt-3 grid min-w-0 grid-cols-[0.76fr_1.26fr_1.08fr_1.17fr] items-center text-[11px] leading-[1.5] text-app-secondary">
                          {[
                            { Icon: CalendarDays, text: formatYear(swipeCar.year), label: 'Godište' },
                            { Icon: Gauge, text: formatKm(swipeCar.mileage), label: 'Kilometraža' },
                            { Icon: Settings2, text: transmissionLabel(swipeCar.specs.transmission), label: 'Menjač' },
                            { Icon: MapPin, text: swipeCar.city || 'Nije navedeno', label: 'Lokacija' },
                          ].map(({ Icon, text, label }, index) => (
                            <span key={label} title={`${label}: ${text}`}
                              className={`flex min-w-0 items-center justify-start gap-1 px-1.5 first:pl-0 last:pr-0 ${index > 0 ? 'border-l border-surface' : ''}`}>
                              <Icon size={12} strokeWidth={1.7} className="shrink-0 text-app-muted" aria-hidden="true" />
                              <span className="min-w-0 truncate tabular-nums">{text}</span>
                            </span>
                          ))}
                        </div>
                        <div className="mt-4 flex min-h-[42px] items-center justify-between gap-3 border-t border-surface pt-3.5">
                          <strong className="min-w-0 shrink-0 whitespace-nowrap font-sans text-[22px] font-bold leading-none tracking-tight tabular-nums text-app-primary sm:text-[24px]">
                            {formatEuro(swipeCar.price)}
                          </strong>
                          <Link href={`/car/${swipeCar.id}`} className="inline-flex shrink-0 items-center gap-[3px] whitespace-nowrap text-[12px] font-medium leading-[18px] text-brand-text sm:text-[13px]"
                            onPointerDown={(event) => event.stopPropagation()}
                            onPointerUp={(event) => event.stopPropagation()}>
                            <span className="leading-[18px]">Pogledaj oglas</span>
                            <ChevronRight size={14} className="block shrink-0 self-center" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex shrink-0 items-center gap-5 mt-3 lg:mt-4 lg:gap-7">
                    <button
                      onClick={() => void handleSwipeSkip()}
                      disabled={isAnimating}
                      className="w-14 h-14 rounded-full bg-tone-negative-surface border-2 border-tone-negative flex items-center justify-center text-tone-negative-ring hover:opacity-80 hover:scale-110 active:scale-95 transition-all duration-200 lg:h-16 lg:w-16"
                      aria-label="Preskoči"
                    >
                      <X size={28} strokeWidth={3} />
                    </button>
                    <span className="text-xs text-app-muted font-medium min-w-[50px] text-center">{swipeIndex + 1} / {swipeCars.length}</span>
                    <button
                      onClick={() => void handleSwipeLike()}
                      disabled={isAnimating}
                      className="w-14 h-14 rounded-full bg-tone-positive-surface border-2 border-tone-positive flex items-center justify-center text-tone-positive-ring hover:opacity-80 hover:scale-110 active:scale-95 transition-all duration-200 lg:h-16 lg:w-16"
                      aria-label="Sviđa mi se"
                    >
                      <Heart size={28} strokeWidth={3} />
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-app-muted lg:hidden">Prevuci desno ako ti se sviđa, levo da preskočiš</p>
                  <p className="hidden items-center gap-2 text-xs text-app-muted opacity-80 lg:flex">
                    <kbd className="rounded-md border border-surface bg-elevated px-2 py-1 font-semibold dark:border-surface">←</kbd>
                    Preskoči
                    <span className="mx-1">·</span>
                    <kbd className="rounded-md border border-surface bg-elevated px-2 py-1 font-semibold dark:border-surface">→</kbd>
                    Sviđa mi se
                  </p>
                </>
              ) : (
                /* All done screen */
                <div className="flex flex-col items-center text-center py-8">
                  <div className="w-20 h-20 rounded-full bg-tone-positive-surface flex items-center justify-center mb-4">
                    <CheckCircle size={40} className="text-tone-positive" />
                  </div>
                  <h2 className="text-xl font-bold text-app-primary dark:text-app-primary mb-2">{!noSwipeResults ? 'Sve pregledano!' : blockedByTerms ? 'Nema oglasa po tvojim uslovima zamene' : 'Nema oglasa za ove filtere'}</h2>
                  <p className="text-sm text-app-secondary dark:text-app-secondary mb-1">{blockedByTerms ? 'Uslovi za tvoj auto isključuju sve oglase. Ublaži ih da vidiš više vozila.' : noSwipeResults ? 'Promeni filtere da vidiš više vozila.' : swipeEligibleCars.length === 0 ? 'Trenutno nema dostupnih oglasa za svajp.' : 'Nema više novih oglasa za svajp.'}</p>
                  <p className="text-xs text-app-muted mb-6">Sačuvano: {saved.length} oglasa</p>
                  <div className="flex gap-3">
                    {blockedByTerms ? <button onClick={() => setTermsOpen(true)} className="min-h-[44px] rounded-lg bg-brand-500 px-4 text-sm font-semibold text-on-accent">Promeni uslove zamene</button> : noSwipeResults ? <button onClick={() => { resetFilters(); setSwipeIndex(0); }} className="rounded-xl bg-elevated px-4 py-2.5 text-sm font-semibold text-app-primary hover:bg-hover-surface">Resetuj filtere</button> : <button onClick={async () => {
                      const reset = await resetPasses();
                      if (!reset.ok) {
                        toast.error(reset.message || 'Preskočeni oglasi nisu vraćeni. Pokušaj ponovo.');
                        return;
                      }
                      // Earlier versions deleted pass rows without reopening the
                      // cards. If that already happened, there is no pass history
                      // left to fetch. Recover from the current marketplace feed,
                      // but never replay cars the user liked.
                      const storedPassIds = new Set(reset.restoredIds);
                      // Primary queue: exact skipped cars that still exist.
                      // If older resets erased the pass records, recover every
                      // available unliked car, independent of search filters.
                      const preferredIds = swipeEligibleCars
                        .filter(car => !likedCarIds.has(car.id))
                        .filter(car => storedPassIds.size === 0 || storedPassIds.has(car.id))
                        .map(car => car.id);
                      // When prior resets removed all passes, replay every
                      // available listing the user has not liked.
                      // Liked cars never come back: they are already in Sačuvano and
                      // in a pending match.
                      const replayIds = preferredIds.length > 0
                        ? preferredIds
                        : swipeEligibleCars.filter(car => !likedCarIds.has(car.id)).map(car => car.id);
                      if (replayIds.length === 0) {
                        toast.message('Trenutno nema dostupnih oglasa za ponovno pregledanje.');
                        return;
                      }
                      setSessionReviewedIds(new Set());
                      setReplaySkippedIds(replayIds);
                      setSwipeIndex(0);
                      setDragX(0);
                      setIsAnimating(false);
                      toast.success(storedPassIds.size > 0 && preferredIds.length > 0
                        ? `Vraćeno ${replayIds.length} preskočenih oglasa.`
                        : `Ponovo prikazano ${replayIds.length} dostupnih oglasa. Tvoje oznake „Sviđa mi se“ su sačuvane.`);
                    }} className="flex items-center gap-2 bg-elevated hover:bg-hover-surface text-app-primary dark:text-app-primary font-semibold px-4 py-2.5 rounded-xl text-sm transition-all">
                      <RotateCcw size={15} /> Ponovi preskočene
                    </button>}
                    <button onClick={exitSwipeMode} className={blockedByTerms ? 'min-h-[44px] rounded-lg border border-surface bg-elevated px-4 text-sm font-semibold text-app-primary' : 'btn-primary text-sm'}>
                      Nazad na oglase
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}
    </>
  );
}
