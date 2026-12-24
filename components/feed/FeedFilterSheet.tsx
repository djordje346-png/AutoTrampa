'use client';

import SearchPanel from '@/components/SearchPanel';
import type { FeedState } from '@/components/feed/use-feed-state';

/** Svajp's filters: the same panel as the feed, opened from the deck header. */
export function FeedFilterSheet({ feed }: { feed: FeedState }) {
  const { setSwipeIndex, filters, updateFilters, resetFilters, filtersOpen, setFiltersOpen, filteredCars, activeFilters, selectedCar } = feed;
  if (!filtersOpen) return null;

  return (
    <SearchPanel
      id="swipe-filters"
      overlay
      filters={filters}
      update={(patch) => { updateFilters(patch); setSwipeIndex(0); }}
      count={filteredCars.length}
      nearCount={feed.nearCount}
      askForCar={false}
      myPrice={selectedCar?.price ?? null}
      onReset={activeFilters > 0 || filters.query.trim() ? () => { resetFilters(); setSwipeIndex(0); } : undefined}
      onClose={() => setFiltersOpen(false)}
    />
  );
}
