'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import SearchPanel from '@/components/SearchPanel';
import type { FeedState } from '@/components/feed/use-feed-state';

/** "Pretraga i filteri": one bar above the feed that unfolds the quick filters. */
export function FeedSearch({ feed }: { feed: FeedState }) {
  const { filters, updateFilters, resetFilters, setFiltersOpen, setSwipeIndex, filteredCars, activeFilters } = feed;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const active = activeFilters + (filters.query.trim() ? 1 : 0);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  return (
    <div ref={ref} className="relative desktop:static">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls={id} className={`control-focus flex min-h-[44px] w-full lg:max-w-[420px] items-center gap-2 rounded-lg border bg-card-surface px-3 text-[14px] font-semibold text-app-primary transition-colors hover:border-control/60 ${open ? 'border-control' : 'border-surface'}`}>
        <Search size={16} className="shrink-0 text-brand-text" aria-hidden="true" />
        <span className="truncate">Pretraga i filteri</span>
        {active > 0 && <span className="rounded-full bg-control px-1.5 text-[11px] font-bold text-control-foreground">{active}</span>}
        <ChevronDown size={16} className={`ml-auto shrink-0 text-app-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <SearchPanel
          id={id}
          className="mt-2 lg:absolute lg:inset-x-0 lg:top-full lg:z-40 lg:shadow-xl"
          filters={filters}
          update={(patch) => { updateFilters(patch); setSwipeIndex(0); }}
          count={filteredCars.length}
          askForCar={false}
          onReset={active > 0 ? () => { resetFilters(); setSwipeIndex(0); } : undefined}
          onAllFilters={() => { setOpen(false); setFiltersOpen(true); }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
