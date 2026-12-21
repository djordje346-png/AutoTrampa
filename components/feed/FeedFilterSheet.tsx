'use client';

import { X } from 'lucide-react';
import { BottomSheet } from '@/components/BottomSheet';
import { FilterSheetBody } from '@/components/FilterPanel';
import type { FeedState } from '@/components/feed/use-feed-state';

/** Focused search modal. Filters remain shared with /search and the home feed. */
export function FeedFilterSheet({ feed }: { feed: FeedState }) {
  const { setSwipeIndex, filters, updateFilters, resetFilters, filtersOpen, setFiltersOpen, filteredCars, advancedFilterCount, showTrade } = feed;

  return (
    <>
        {/* Focused search modal. Filters remain shared with /search and the home feed. */}
        <BottomSheet
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          title="Pretraži automobile"
          bare
          className="flex !max-h-[min(92dvh,840px)] flex-col !overflow-hidden !p-0 sm:max-w-xl sm:!max-h-[min(88dvh,800px)]"
        >
          <div className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-surface sm:hidden" aria-hidden="true" />
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-surface px-4 pb-3 pt-3 dark:border-surface sm:px-5 sm:pt-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[17px] font-bold leading-6 tracking-tight text-app-primary dark:text-app-primary sm:text-lg">Pretraži automobile</h2>
                {advancedFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-control/15 px-1.5 text-[11px] font-bold text-control">
                    {advancedFilterCount}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] leading-4 text-app-muted">Pronađi vozilo po svojim kriterijumima.</p>
            </div>
            <button type="button" onClick={() => setFiltersOpen(false)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-surface bg-elevated text-app-secondary transition-colors hover:bg-hover-surface hover:text-app-primary focus-visible:outline-2 focus-visible:outline-control"
              aria-label="Zatvori pretragu">
              <X size={16} />
            </button>
          </div>
          <div className="scrollbar-hide min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-4 py-3.5 sm:px-5 sm:py-4">
            <FilterSheetBody
              filters={filters}
              update={updateFilters}
              onReset={() => { resetFilters(); setSwipeIndex(0); }}
              showTrade={false}
              hideInlineReset
              className="min-w-0 space-y-3.5 [&>section]:min-w-0 [&>section:not(:last-child)]:border-b [&>section:not(:last-child)]:border-surface [&>section:not(:last-child)]:pb-3.5"
            />
          </div>
          <div className="flex shrink-0 items-center gap-2 border-t border-surface bg-card-surface px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_24px_rgba(0,0,0,0.06)] dark:border-surface dark:bg-card-surface sm:px-5">
            <button type="button" onClick={() => { resetFilters(); setSwipeIndex(0); }}
              className="shrink-0 rounded-xl px-2 py-2.5 text-[12px] font-semibold text-app-secondary transition-colors hover:bg-elevated hover:text-app-primary">
              Poništi sve
            </button>
            <button type="button" onClick={() => setFiltersOpen(false)}
              className="min-h-[44px] min-w-0 flex-1 rounded-xl bg-brand-500 px-3 py-2.5 text-[13px] font-bold text-on-accent transition-colors hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
              Prikaži {filteredCars.length} {filteredCars.length === 1 ? 'oglas' : 'oglasa'}
            </button>
          </div>
        </BottomSheet>
    </>
  );
}
