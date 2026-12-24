'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import SearchPanel from '@/components/SearchPanel';
import type { FeedState } from '@/components/feed/use-feed-state';

/** "Pretraga i filteri": one bar above the feed that unfolds the quick filters. */
export function FeedSearch({ feed }: { feed: FeedState }) {
  const { filters, updateFilters, resetFilters, setSwipeIndex, filteredCars, activeFilters } = feed;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // The band above takes most of a phone screen: bring the bar to the top so
  // the panel and its "Prikaži" button are not left behind the bottom nav.
  useEffect(() => {
    if (open && window.innerWidth < 1024) buttonRef.current?.scrollIntoView({ block: 'start' });
  }, [open]);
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
    <div ref={ref} className="contents lg:relative lg:block desktop:static">
      <button ref={buttonRef} type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls={id} className={`control-focus flex scroll-mt-20 min-h-[44px] min-w-0 flex-1 lg:w-full items-center gap-2 rounded-lg border bg-card-surface px-3 text-[14px] font-semibold text-app-primary transition-colors hover:border-control/60 ${open ? 'border-control' : 'border-surface'}`}>
        <Search size={16} className="shrink-0 text-brand-text" aria-hidden="true" />
        <span className="truncate"><span className="sm:hidden">Filteri</span><span className="hidden sm:inline">Pretraga i filteri</span></span>
        {active > 0 && <span className="rounded-full bg-control px-1.5 text-[11px] font-bold text-control-foreground">{active}</span>}
        <ChevronDown size={16} className={`ml-auto shrink-0 text-app-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <SearchPanel
          id={id}
          className="order-last w-full basis-full lg:absolute lg:inset-x-0 lg:top-full lg:z-40 lg:shadow-xl"
          filters={filters}
          update={(patch) => { updateFilters(patch); setSwipeIndex(0); }}
          count={filteredCars.length}
          askForCar={false}
          onReset={active > 0 ? () => { resetFilters(); setSwipeIndex(0); } : undefined}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
