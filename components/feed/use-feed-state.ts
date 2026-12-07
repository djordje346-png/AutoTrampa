'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getTradeLabel } from '@/lib/trade';
import { Car, MyGarageCar } from '@/types';
import { garageErrorMessage, useGarage } from '@/hooks/use-garage';
import { useSaved } from '@/hooks/use-saved';
import { useSwipes } from '@/hooks/use-swipes';
import { useMatchLike } from '@/hooks/use-match-like';
import { useActiveOfferIds } from '@/hooks/use-offers';
import { usePreferences } from '@/hooks/use-preferences';
import { getAlternativeCars, useFilteredCars } from '@/hooks/use-filtered-cars';
import { countActiveFilters, useSearchPrefs } from '@/hooks/use-search-prefs';
import { useAuth } from '@/hooks/use-auth';
import { useUser } from '@/hooks/use-user';
import { toast } from 'sonner';
import { requestPhoneAction } from '@/hooks/use-phone-gate';
import { useSmartSwaps } from '@/hooks/use-smart-swaps';
import { useListingMessage } from '@/hooks/use-listing-message';
import { LISTINGS_PER_PAGE, useListingPagination } from '@/hooks/use-listing-pagination';
import { useFeedView } from '@/hooks/use-feed-view';
import { useMessages } from '@/hooks/use-messages';
import { UUID_RE } from '@/components/feed/feed-constants';
import { buildSwipeQueue, isWithinTradeBudget } from '@/lib/swipe-queue';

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
  const { cars, selectedCar, selectedId, selectCar, addCar, canAddCar, limit, mounted } = useGarage();
  const { saved, save } = useSaved();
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
  const [mobileQuickFilter, setMobileQuickFilter] = useState<'all' | 'diesel' | 'petrol' | 'automatic' | 'suv' | 'newer'>('all');
  const { preferences, mounted: preferencesMounted } = usePreferences();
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
  const dragStart = useRef<{ x: number } | null>(null);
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
    requestPhoneAction(() => setShowAddForm(true), profile.phone);
  }, [pendingAddCar, profile.id, profile.phone, profileReady, userId, onPendingAddCarHandled]);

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
   * All filtering and ordering lives in one hook, shared with Pretraga, so a
   * filter means the same thing on both screens. `selectedCar` is passed as
   * null when the garage is empty, which switches the trade filter off.
   */
  const quickCars = useMemo(() => marketplaceCars.filter(car => {
    switch (mobileQuickFilter) {
      case 'diesel': return car.specs.fuelType === 'Diesel';
      case 'petrol': return car.specs.fuelType === 'Petrol';
      case 'automatic': return /auto|dsg|cvt|tiptronic|steptronic/i.test(car.specs.transmission ?? '');
      case 'suv': return car.bodyType === 'SUV';
      case 'newer': return car.year != null && car.year >= 2015;
      default: return true;
    }
  }), [marketplaceCars, mobileQuickFilter]);
  const filteredCars = useFilteredCars(
    quickCars,
    filters,
    tradeAware ? selectedCar : null,
    budget,
    noTopUp,
    selectedCar?.city ?? '',
    preferences.radius,
    preferences.bodyPrefs,
    preferences.favoriteModels,
    preferences.prioritizeFavoriteModels,
    preferences.tradePreference,
  );

  const hasSearchCriteria = countActiveFilters(filters, true) > 0;
  const showAlternatives = hasSearchCriteria && filteredCars.length < LISTINGS_PER_PAGE;
  const alternativeCars = useMemo(
    () => showAlternatives
      ? getAlternativeCars(
          quickCars, filteredCars, filters, tradeAware ? selectedCar : null,
          budget, noTopUp, selectedCar?.city ?? '', preferences.radius, preferences.bodyPrefs,
          preferences.favoriteModels, preferences.prioritizeFavoriteModels, preferences.tradePreference,
        )
      : [],
    [showAlternatives, quickCars, filteredCars, filters, tradeAware, selectedCar, budget, noTopUp, preferences.radius, preferences.bodyPrefs, preferences.favoriteModels, preferences.prioritizeFavoriteModels, preferences.tradePreference],
  );
  // Reciprocal candidates are shown separately, before the ordinary feed.
  // Neither a recommendation nor a star creates a confirmed Match.
  const allDisplayCars = useMemo(
    () => showAlternatives ? [...filteredCars, ...alternativeCars] : filteredCars,
    [showAlternatives, filteredCars, alternativeCars],
  );
  const smartSwapCars = useMemo(
    () => allDisplayCars.filter(car => smartSwapScores.has(car.id))
      .sort((a, b) => (smartSwapScores.get(b.id) ?? 0) - (smartSwapScores.get(a.id) ?? 0))
      .slice(0, 3),
    [allDisplayCars, smartSwapScores],
  );
  const displayCars = useMemo(
    () => allDisplayCars.filter(car => !smartSwapCars.some(smart => smart.id === car.id)),
    [allDisplayCars, smartSwapCars],
  );
  const ordinaryExactCount = filteredCars.filter(car => !smartSwapCars.some(smart => smart.id === car.id)).length;
  const pagination = useListingPagination(displayCars, JSON.stringify([smartSwapCars.map(car => car.id), filters, selectedCar?.id, selectedCar?.price, selectedCar?.city, budget, noTopUp, preferences.radius, preferences.bodyPrefs, preferences.favoriteModels, preferences.prioritizeFavoriteModels, preferences.tradePreference, mobileQuickFilter, userId]), marketplaceReady && filtersMounted && mounted && preferencesMounted);

  const activeFilters = countActiveFilters(filters);
  const advancedFilterCount = countActiveFilters({ ...filters, trade: 'all' });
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
  }, [selectedId, filters]);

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
    if (!requireAuth('Prijavi se da pošalješ ponudu za zamenu', () => requestPhoneAction(() => setOfferCar(car)))) return;
    requestPhoneAction(() => setOfferCar(car));
  }

  function handleAddListing() {
    const continueToListing = () => {
      const savedPhone = profileReady && profile.id === userId ? profile.phone : null;
      requestPhoneAction(() => setShowAddForm(true), savedPhone);
    };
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
    toast.success('Vozilo dodato. Sada izaberi šta želiš u zamenu.');
  }

  function enterSwipeMode() {
    setDragX(0);
    setViewMode('swipe');
  }

  function flyAway(dir: 'left' | 'right') {
    setIsAnimating(true);
    setDragX(dir === 'right' ? 500 : -500);
    setTimeout(() => {
      setSwipeIndex(i => i + 1);
      setDragX(0);
      setIsAnimating(false);
    }, 300);
  }

  async function handleSwipeLike() {
    if (!swipeCar || isAnimating) return;
    setIsAnimating(true);
    setSessionReviewedIds((previous) => new Set(previous).add(swipeCar.id));
    const liked = await likeCar(swipeCar);
    if (!liked) {
      setIsAnimating(false);
      setSessionReviewedIds((previous) => {
        const next = new Set(previous);
        next.delete(swipeCar.id);
        return next;
      });
      return;
    }
    flyAway('right');
  }

  async function handleSwipeSkip() {
    if (isAnimating || !swipeCar) return;
    if (userId && UUID_RE.test(swipeCar.id)) {
      setIsAnimating(true);
      setSessionReviewedIds((previous) => new Set(previous).add(swipeCar.id));
      const result = await recordSwipe(
        swipeCar.id,
        selectedCar && UUID_RE.test(selectedCar.id) ? selectedCar.id : null,
        false,
      );
      if (!result.ok) {
        setIsAnimating(false);
        setSessionReviewedIds((previous) => {
          const next = new Set(previous);
          next.delete(swipeCar.id);
          return next;
        });
        toast.error('Oglas nije preskočen. Pokušaj ponovo.');
        return;
      }
    }
    flyAway('left');
  }

  function handlePointerDown(e: React.PointerEvent) {
    if (isAnimating) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a')) return;
    dragStart.current = { x: e.clientX };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragStart.current || isAnimating) return;
    setDragX(e.clientX - dragStart.current.x);
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (!dragStart.current || isAnimating) return;
    const dx = e.clientX - dragStart.current.x;
    dragStart.current = null;
    if (dx > 100) {
      void handleSwipeLike();
    } else if (dx < -100) {
      void handleSwipeSkip();
    } else {
      setDragX(0);
    }
  }

  function exitSwipeMode() {
    void refreshSwipes();
    setViewMode('grid');
    setDragX(0);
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
  const swipeAlternativePool = useMemo(
    () => getAlternativeCars(
      marketplaceCars, filteredCars, filters, tradeAware ? selectedCar : null,
      budget, noTopUp, selectedCar?.city ?? '', preferences.radius, preferences.bodyPrefs,
      preferences.favoriteModels, preferences.prioritizeFavoriteModels, preferences.tradePreference,
    ).filter((car) => isWithinTradeBudget(car, tradeAware ? selectedCar : null, budget, noTopUp)),
    [marketplaceCars, filteredCars, filters, tradeAware, selectedCar, budget, noTopUp, preferences.radius, preferences.bodyPrefs, preferences.favoriteModels, preferences.prioritizeFavoriteModels, preferences.tradePreference],
  );
  const isUnseenInSwipe = (car: Car) => !userId || !reviewedCarIds.has(car.id) || sessionReviewedIds.has(car.id);
  const swipeQueue = replaySkippedIds !== null
    ? {
        cars: replaySkippedIds.map(id => swipeEligibleCars.find(car => car.id === id)).filter((car): car is Car => Boolean(car)),
        firstAlternativeIndex: null,
      }
    : buildSwipeQueue(filteredCars.filter(isUnseenInSwipe), swipeAlternativePool.filter(isUnseenInSwipe), smartSwapScores);
  const swipeCars = swipeQueue.cars;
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
    mobileQuickFilter,
    setMobileQuickFilter,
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
    quickCars,
    filteredCars,
    hasSearchCriteria,
    showAlternatives,
    alternativeCars,
    allDisplayCars,
    smartSwapCars,
    displayCars,
    ordinaryExactCount,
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
    exitSwipeMode,
    showTrade,
    swipeEligibleCars,
    swipeCars,
    swipeCar,
    swipeIsAlternative,
    swipeIsSmartSwap,
    smartSwapsSettled,
    noSwipeResults,
    swipeTl,
    keyboardSwipeActions,
  };
}

export type FeedState = ReturnType<typeof useFeedState>;
