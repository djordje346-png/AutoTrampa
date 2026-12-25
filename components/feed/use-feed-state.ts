'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getTradeLabel, type TradeTone } from '@/lib/trade';
import { Car, MyGarageCar } from '@/types';
import { garageErrorMessage, useGarage } from '@/hooks/use-garage';
import { useSaved } from '@/hooks/use-saved';
import { useSwipes } from '@/hooks/use-swipes';
import { useMatchLike } from '@/hooks/use-match-like';
import { useActiveOfferIds } from '@/hooks/use-offers';
import { usePreferences } from '@/hooks/use-preferences';
import { farStart, getAlternativeCars, nearTest, useFilteredCars } from '@/hooks/use-filtered-cars';
import { countActiveFilters, useSearchPrefs, useDistanceNeedsCity } from '@/hooks/use-search-prefs';
import { hasCityCoordinates } from '@/lib/city-coordinates';
import { useAuth } from '@/hooks/use-auth';
import { useUser } from '@/hooks/use-user';
import { toast } from '@/lib/toast';
import { useSmartSwaps } from '@/hooks/use-smart-swaps';
import { useListingMessage } from '@/hooks/use-listing-message';
import { LISTINGS_PER_PAGE, useListingPagination } from '@/hooks/use-listing-pagination';
import { useFeedView } from '@/hooks/use-feed-view';
import { useMessages } from '@/hooks/use-messages';
import { UUID_RE } from '@/components/feed/feed-constants';
import { buildSwipeQueue } from '@/lib/swipe-queue';
import { matchesCarPreferences, partitionByPreferences, type TradeDirection } from '@/lib/listing-ranking';

/**
 * All state, derived data and handlers of the signed-in feed. The parts in
 * components/feed render from the returned object, so the screen is split
 * by what it shows while the logic stays in one place.
 */
export function useFeedState({
  marketplaceCars,
  marketplaceReady,
  pendingAddCar,
  onPendingAddCarHandled,
}: {
  marketplaceCars: Car[];
  marketplaceReady: boolean;
  pendingAddCar: boolean;
  onPendingAddCarHandled: () => void;
}) {
  const router = useRouter();
  const { cars, selectedCar, selectedId, selectCar, addCar, canAddCar, limit, mounted, loadedFor } = useGarage();
  const { saved, save, toggleSave } = useSaved();
  const { isLoggedIn, userId, mounted: authReady, requireAuth } = useAuth();
  const { user: profile, profileReady } = useUser();
  const { reviewedCarIds, likedCarIds, recordSwipe, resetPasses, refresh: refreshSwipes } = useSwipes();
  const { likeCar, isLiking } = useMatchLike(recordSwipe, save);
  const [offerCar, setOfferCar] = useState<Car | null>(null);
  const activeOfferIds = useActiveOfferIds(selectedCar?.id);
  const { openMessage, messagingId } = useListingMessage();
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCarPreferencesId, setNewCarPreferencesId] = useState<string | null>(null);
  const { viewMode, setViewMode } = useFeedView();
  const { unreadMatches } = useMessages({ poll: viewMode === 'swipe' });
  const [swipeIndex, setSwipeIndex] = useState(0);
  const { preferences, mounted: preferencesMounted, update: updatePreferences } = usePreferences();
  const budget = preferences.budget;
  const noTopUp = preferences.noTopUp;
  const { scoreById: smartSwapScores, settled: smartSwapsSettled } = useSmartSwaps(selectedCar, preferences, userId, preferencesMounted && mounted && authReady && isLoggedIn);
  const { filters, update: updateFilters, reset: resetFilters, filtersOpen, setFiltersOpen, mounted: filtersMounted } = useSearchPrefs();
  const [dragX, setDragX] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [sessionReviewedIds, setSessionReviewedIds] = useState<Set<string>>(new Set());
  const [replaySkippedIds, setReplaySkippedIds] = useState<string[] | null>(null);
  const selectorRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; at: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const flyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deck = useRef<Car[]>([]);
  const pendingAddCarHandled = useRef(false);
  const gridScrollTop = useRef(0);
  const previousView = useRef(viewMode);

  useEffect(() => {
    const restore = viewMode === 'grid' && previousView.current === 'swipe';
    previousView.current = viewMode;
    if (viewMode !== 'grid') return;
    const frame = restore ? window.requestAnimationFrame(() => window.scrollTo(0, gridScrollTop.current)) : null;
    const rememberPosition = () => { gridScrollTop.current = window.scrollY; };
    window.addEventListener('scroll', rememberPosition, { passive: true });
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', rememberPosition);
    };
  }, [viewMode]);

  useEffect(() => {
    if (!pendingAddCar) {
      pendingAddCarHandled.current = false;
      return;
    }
    if (pendingAddCarHandled.current || !profileReady || profile.id !== userId) return;

    pendingAddCarHandled.current = true;
    onPendingAddCarHandled();
    setShowAddForm(true);
  }, [pendingAddCar, profile.id, profileReady, userId, onPendingAddCarHandled]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (selectorRef.current && !selectorRef.current.contains(e.target as Node)) {
        setSelectorOpen(false);
      }
    }
    if (selectorOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [selectorOpen]);

  /**
   * Trade maths needs BOTH a signed-in user and a car of their own to compare
   * against. Without the car there is no "doplata" to speak of, so the trade
   * label and the value filters stay off rather than inventing one.
   */
  const tradeAware = authReady && isLoggedIn && selectedCar !== null;

  /**
   * Search filters (shared with Pretraga) decide what the user is looking at;
   * the selected car's preferences decide which of those suit that car. Cars
   * that match the search but not the preferences are kept, in their own
   * section below, so nothing disappears without a trace.
   */
  const myCarForTrade = tradeAware ? selectedCar : null;
  const originCity = selectedCar?.city ?? '';
  useDistanceNeedsCity(hasCityCoordinates(originCity), authReady && mounted && loadedFor === userId);
  const searchResults = useFilteredCars(marketplaceCars, filters, myCarForTrade, preferences, originCity);
  const { matching: filteredCars, outside: outsidePreferenceCars } = useMemo(
    () => partitionByPreferences(searchResults, myCarForTrade, preferences),
    [searchResults, myCarForTrade, preferences],
  );

  const hasSearchCriteria = countActiveFilters(filters, true) > 0;
  const showAlternatives = hasSearchCriteria && filteredCars.length < LISTINGS_PER_PAGE;
  // Listings outside the search filters that still suit the car's preferences.
  const relaxedCars = useMemo(
    () => getAlternativeCars(marketplaceCars, searchResults, filters, myCarForTrade, preferences, originCity)
      .filter((car) => matchesCarPreferences(car, myCarForTrade, preferences)),
    [marketplaceCars, searchResults, filters, myCarForTrade, preferences, originCity],
  );
  const alternativeCars = showAlternatives ? relaxedCars : [];
  // Reciprocal candidates are shown separately, before the ordinary feed.
  // Neither a recommendation nor a star creates a confirmed Match.
  const smartSwapCars = useMemo(
    () => [...filteredCars, ...alternativeCars].filter(car => smartSwapScores.has(car.id))
      .sort((a, b) => (smartSwapScores.get(b.id) ?? 0) - (smartSwapScores.get(a.id) ?? 0))
      .slice(0, 3),
    [filteredCars, alternativeCars, smartSwapScores],
  );
  const { displayCars, farStartIndex, alternativesStartIndex, outsideStartIndex } = useMemo(() => {
    const smartIds = new Set(smartSwapCars.map(car => car.id));
    const notSmart = (car: Car) => !smartIds.has(car.id);
    const exact = filteredCars.filter(notSmart);
    const relaxed = alternativeCars.filter(notSmart);
    const outside = outsidePreferenceCars.filter(notSmart);
    return {
      displayCars: [...exact, ...relaxed, ...outside],
      farStartIndex: farStart(exact, filters, originCity),
      alternativesStartIndex: relaxed.length > 0 ? exact.length : null,
      outsideStartIndex: outside.length > 0 ? exact.length + relaxed.length : null,
    };
  }, [filteredCars, alternativeCars, outsidePreferenceCars, smartSwapCars, filters, originCity]);
  const nearCount = useMemo(() => {
    const near = nearTest(filters, originCity);
    return near ? filteredCars.filter(near).length : null;
  }, [filteredCars, filters, originCity]);
  // A quick look by who pays the difference. It narrows the grid only: unlike the
  // trade preference it is not saved, and the swipe deck ignores it.
  const [toneFilter, setToneFilter] = useState<'all' | TradeTone>('all');
  const toneCounts = useMemo(() => {
    const counts = { all: 0, 'they-add': 0, even: 0, 'you-add': 0 };
    if (!selectedCar) return counts;
    // Only real matches are counted, so these agree with "Prikaži N oglasa".
    for (const car of filteredCars) {
      counts.all += 1;
      counts[getTradeLabel(selectedCar, car).tone] += 1;
    }
    return counts;
  }, [selectedCar, filteredCars]);
  // A choice that no longer matches anything falls back to the whole list.
  const tone = selectedCar && toneCounts[toneFilter] > 0 ? toneFilter : 'all';
  const grid = useMemo(() => {
    if (tone === 'all' || !selectedCar) return { smart: smartSwapCars, cars: displayCars, farStartIndex, alternativesStartIndex, outsideStartIndex };
    const matching = new Set(filteredCars.map(car => car.id));
    const fits = (car: Car) => matching.has(car.id) && getTradeLabel(selectedCar, car).tone === tone;
    const cars = displayCars.filter(fits);
    return { smart: smartSwapCars.filter(fits), cars, farStartIndex: farStart(cars, filters, originCity), alternativesStartIndex: null, outsideStartIndex: null };
  }, [tone, selectedCar, filteredCars, smartSwapCars, displayCars, farStartIndex, alternativesStartIndex, outsideStartIndex, filters, originCity]);
  const pagination = useListingPagination(grid.cars, JSON.stringify([smartSwapCars.map(car => car.id), filters, selectedCar?.id, selectedCar?.price, selectedCar?.city, budget, noTopUp, preferences.minReceived, preferences.bodyPrefs, preferences.favoriteModels, preferences.prioritizeFavoriteModels, preferences.tradePreference, userId, tone]), marketplaceReady && filtersMounted && mounted && preferencesMounted);

  /** The trade-direction bar edits the selected car's preference, not a filter. */
  async function setTradeDirection(direction: TradeDirection) {
    setSwipeIndex(0);
    const result = await updatePreferences({
      tradePreference: direction,
      ...(direction !== 'cheaper' ? { minReceived: 0 } : {}),
      // Paying on top and "no top-up" contradict each other.
      ...(direction === 'expensive' ? { noTopUp: false } : {}),
    });
    if (!result.ok) toast.error(result.message || 'Tip zamene nije sačuvan. Pokušaj ponovo.');
  }

  const activeFilters = countActiveFilters(filters);
  const advancedFilterCount = countActiveFilters(filters);
  const activeCarName = selectedCar
    ? [selectedCar.brand, selectedCar.model].filter(Boolean).join(' ')
    : '';

  useEffect(() => {
    if (viewMode === 'swipe') {
      setShowSwipeHint(true);
      const t = setTimeout(() => setShowSwipeHint(false), 2800);
      return () => clearTimeout(t);
    } else {
      setShowSwipeHint(false);
    }
  }, [viewMode]);

  useEffect(() => {
    setSwipeIndex(0);
    setSessionReviewedIds(new Set());
    setReplaySkippedIds(null);
  }, [selectedId, filters, preferences.tradePreference, preferences.budget, preferences.noTopUp, preferences.minReceived]);

  function openOffer(car: Car) {
    if (!UUID_RE.test(car.id) || !car.ownerId) {
      toast.message('Demo oglasi služe za pregled. Ponudu možeš poslati za stvarni oglas.');
      return;
    }
    if (!selectedCar) {
      toast.error('Prvo dodaj svoj auto u garažu.', {
        action: { label: 'Garaža', onClick: () => router.push('/garage') },
      });
      return;
    }
    if (!requireAuth('Prijavi se da pošalješ ponudu za zamenu', () => setOfferCar(car))) return;
    setOfferCar(car);
  }

  function handleAddListing() {
    const continueToListing = () => setShowAddForm(true);
    if (!requireAuth('Prijavi se i dodaj svoj oglas', continueToListing)) return;
    continueToListing();
  }

  async function handleAddCar(form: MyGarageCar) {
    const result = await addCar(form);
    if (!result.ok) {
      toast.error(garageErrorMessage(result.error, 'add', limit));
      return;
    }
    const createdId = result.id ?? form.id;
    selectCar(createdId);
    setShowAddForm(false);
    setNewCarPreferencesId(createdId);
    toast.success('Auto je dodat. Sada izaberi šta želiš u zamenu.');
  }

  function enterSwipeMode() {
    setDragX(0);
    setViewMode('swipe');
  }

  /** The card leaves at once; saving goes on behind it. */
  function flyAway(dir: 'left' | 'right') {
    setIsAnimating(true);
    setDragX((dir === 'right' ? 1 : -1) * Math.max(500, Math.min(window.innerWidth, 900)));
    flyTimer.current = setTimeout(() => {
      flyTimer.current = null;
      setSwipeIndex(i => i + 1);
      setDragX(0);
      setIsAnimating(false);
    }, 280);
  }

  /** The choice was not saved: bring that card back, unless the user is already past the next one. */
  function returnCard(carId: string) {
    if (flyTimer.current !== null) {
      clearTimeout(flyTimer.current);
      flyTimer.current = null;
      setIsAnimating(false);
    } else {
      setSwipeIndex(i => (i > 0 && deck.current[i - 1]?.id === carId ? i - 1 : i));
    }
    setDragX(0);
    setSessionReviewedIds((previous) => {
      const next = new Set(previous);
      next.delete(carId);
      return next;
    });
  }

  async function handleSwipeLike() {
    if (!swipeCar || isAnimating) return;
    const car = swipeCar;
    // Without a car to offer nothing is sent, so the card stays where it is.
    if (car.ownerId && (!selectedCar || car.ownerId === userId)) {
      setDragX(0);
      void likeCar(car);
      return;
    }
    setSessionReviewedIds((previous) => new Set(previous).add(car.id));
    flyAway('right');
    if (!(await likeCar(car))) returnCard(car.id);
  }

  async function handleSwipeSkip() {
    if (isAnimating || !swipeCar) return;
    const car = swipeCar;
    flyAway('left');
    if (!userId || !UUID_RE.test(car.id)) return;
    setSessionReviewedIds((previous) => new Set(previous).add(car.id));
    const result = await recordSwipe(car.id, selectedCar && UUID_RE.test(selectedCar.id) ? selectedCar.id : null, false);
    if (result.ok) return;
    returnCard(car.id);
    toast.error('Oglas nije preskočen. Pokušaj ponovo.');
  }

  function handlePointerDown(e: React.PointerEvent) {
    if (isAnimating || !e.isPrimary) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a')) return;
    dragStart.current = { x: e.clientX, at: e.timeStamp };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragStart.current || isAnimating || !e.isPrimary) return;
    setDragX(e.clientX - dragStart.current.x);
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (!dragStart.current || isAnimating || !e.isPrimary) return;
    const dx = e.clientX - dragStart.current.x;
    const speed = Math.abs(dx) / Math.max(1, e.timeStamp - dragStart.current.at);
    dragStart.current = null;
    setDragging(false);
    // A long drag or a quick flick (px/ms); a slow nudge goes back.
    const decided = Math.abs(dx) > 100 || (Math.abs(dx) > 40 && speed > 0.3);
    if (!decided) setDragX(0);
    else if (dx > 0) void handleSwipeLike();
    else void handleSwipeSkip();
  }

  function handlePointerCancel() {
    dragStart.current = null;
    setDragging(false);
    setDragX(0);
  }

  function exitSwipeMode() {
    void refreshSwipes();
    setViewMode('grid');
    handlePointerCancel();
  }

  const showTrade = tradeAware;
  // Demo listings are browsable in swipe; their actions stay local and cannot match.
  // Swipe replay must not be constrained by the current feed filters.
  // A skipped listing can be excluded by price, trade direction or radius,
  // even while it remains available in the marketplace.
  const swipeEligibleCars = marketplaceCars;
  // Once the filtered deck runs out, swipe keeps going with listings outside
  // the filters that are still a sensible trade for the user's car (budget,
  // no-top-up or similar value), ranked by the feed's usual rules.
  // Past the filtered deck, swipe continues with listings outside the search
  // filters that still suit the selected car's preferences.
  const swipeAlternativePool = relaxedCars;
  const isUnseenInSwipe = (car: Car) => !userId || !reviewedCarIds.has(car.id) || sessionReviewedIds.has(car.id);
  const swipeQueue = replaySkippedIds !== null
    ? {
        cars: replaySkippedIds.map(id => swipeEligibleCars.find(car => car.id === id)).filter((car): car is Car => Boolean(car)),
        firstAlternativeIndex: null,
      }
    : buildSwipeQueue(filteredCars.filter(isUnseenInSwipe), swipeAlternativePool.filter(isUnseenInSwipe), smartSwapScores);
  const swipeCars = swipeQueue.cars;
  deck.current = swipeCars;
  const swipeCar = swipeCars[swipeIndex];
  const swipeIsAlternative = swipeQueue.firstAlternativeIndex !== null && swipeIndex >= swipeQueue.firstAlternativeIndex;
  const swipeIsSmartSwap = Boolean(swipeCar && !swipeIsAlternative && smartSwapScores.has(swipeCar.id));
  const noSwipeResults = replaySkippedIds === null && filteredCars.length === 0 && swipeAlternativePool.length === 0;
  const swipeTl = swipeCar && showTrade ? getTradeLabel(selectedCar, swipeCar) : null;
  const keyboardSwipeActions = useRef<{ skip: () => void; like: () => void }>({
    skip: () => undefined,
    like: () => undefined,
  });
  keyboardSwipeActions.current = {
    skip: () => { void handleSwipeSkip(); },
    like: () => { void handleSwipeLike(); },
  };

  useEffect(() => {
    if (viewMode !== 'swipe' || !swipeCar || offerCar || showAddForm || filtersOpen || selectorOpen) return;

    function handleSwipeKeyDown(event: KeyboardEvent) {
      if (window.innerWidth < 1024 || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, [role="dialog"]'))
      ) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        keyboardSwipeActions.current.skip();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        keyboardSwipeActions.current.like();
      }
    }

    window.addEventListener('keydown', handleSwipeKeyDown);
    return () => window.removeEventListener('keydown', handleSwipeKeyDown);
  }, [viewMode, swipeCar, offerCar, showAddForm, filtersOpen, selectorOpen]);

  return {
    marketplaceCars,
    originCity,
    marketplaceReady,
    pendingAddCar,
    onPendingAddCarHandled,
    router,
    cars,
    selectedCar,
    selectedId,
    selectCar,
    addCar,
    canAddCar,
    limit,
    mounted,
    saved,
    save,
    isLoggedIn,
    userId,
    authReady,
    requireAuth,
    profile,
    profileReady,
    reviewedCarIds,
    likedCarIds,
    recordSwipe,
    resetPasses,
    refreshSwipes,
    likeCar,
    toggleSave,
    isLiking,
    offerCar,
    setOfferCar,
    activeOfferIds,
    openMessage,
    messagingId,
    selectorOpen,
    setSelectorOpen,
    showAddForm,
    setShowAddForm,
    newCarPreferencesId,
    setNewCarPreferencesId,
    viewMode,
    setViewMode,
    unreadMatches,
    swipeIndex,
    setSwipeIndex,
    preferences,
    preferencesMounted,
    budget,
    noTopUp,
    smartSwapScores,
    filters,
    updateFilters,
    resetFilters,
    filtersOpen,
    setFiltersOpen,
    filtersMounted,
    dragX,
    setDragX,
    isAnimating,
    setIsAnimating,
    showSwipeHint,
    setShowSwipeHint,
    sessionReviewedIds,
    setSessionReviewedIds,
    replaySkippedIds,
    setReplaySkippedIds,
    selectorRef,
    dragStart,
    pendingAddCarHandled,
    gridScrollTop,
    previousView,
    tradeAware,
    filteredCars,
    hasSearchCriteria,
    showAlternatives,
    alternativeCars,
    smartSwapCars,
    displayCars,
    grid,
    tone,
    toneCounts,
    setToneFilter,
    pagination,
    activeFilters,
    advancedFilterCount,
    activeCarName,
    openOffer,
    handleAddListing,
    handleAddCar,
    enterSwipeMode,
    flyAway,
    handleSwipeLike,
    handleSwipeSkip,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    dragging,
    exitSwipeMode,
    showTrade,
    swipeEligibleCars,
    swipeCars,
    swipeCar,
    swipeIsAlternative,
    swipeIsSmartSwap,
    smartSwapsSettled,
    outsidePreferenceCars,
    nearCount,
    isNear: nearTest(filters, originCity),
    alternativesStartIndex,
    outsideStartIndex,
    setTradeDirection,
    updatePreferences,
    noSwipeResults,
    swipeTl,
    keyboardSwipeActions,
  };
}

export type FeedState = ReturnType<typeof useFeedState>;
