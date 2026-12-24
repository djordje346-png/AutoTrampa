'use client';

import { useEffect, useRef, useState } from 'react';
import { CarFront, Check, ChevronDown, Plus } from 'lucide-react';
import { MobilePreferences } from '@/components/MobilePreferences';
import { FeedSearch } from '@/components/feed/FeedSearch';
import type { FeedState } from '@/components/feed/use-feed-state';
import { isActiveCar } from '@/hooks/use-garage';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import { formatEuro, formatYear } from '@/lib/cars';
import { displayValue } from '@/lib/car-row';
import type { SearchFilters } from '@/hooks/use-search-prefs';

const TONES = [
  { value: 'all', label: 'Sve' },
  { value: 'they-add', label: 'Doplata tebi' },
  { value: 'even', label: 'Ravna' },
  { value: 'you-add', label: 'Doplaćuješ' },
] as const;

/** The top of the signed-in feed: your car, who pays the difference, search and sort. */
export function FeedToolbar({ feed }: { feed: FeedState }) {
  const { cars, selectedCar, selectedId, selectCar, canAddCar, handleAddListing: onAddCar, filters, updateFilters, marketplaceReady, filteredCars, outsidePreferenceCars, tone, toneCounts, setToneFilter } = feed;
  const [carPickerOpen, setCarPickerOpen] = useState(false);
  const carPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!carPickerOpen) return;

    function closeOnOutsideClick(event: MouseEvent) {
      if (carPickerRef.current && !carPickerRef.current.contains(event.target as Node)) {
        setCarPickerOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setCarPickerOpen(false);
    }

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [carPickerOpen]);

  if (!selectedCar) return null;
  const count = tone === 'all' ? filteredCars.length : toneCounts[tone];

  return (
    <section className="app-container relative z-20 mt-3 flex min-w-0 flex-col gap-2.5 desktop:mt-5" aria-label="Tvoj auto za zamenu">
      <div className="flex min-w-0 flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-surface bg-card-surface p-2.5 lg:w-[380px] lg:shrink-0 desktop:w-[420px]">
          <div className="relative min-w-0 flex-1" ref={carPickerRef}>
            <h1 className="min-w-0">
              <button type="button" onClick={() => setCarPickerOpen((open) => !open)} aria-expanded={carPickerOpen}
                aria-label={`Zamene za ${brandLabel(selectedCar.brand)} ${modelLabel(selectedCar.model)}, ${formatEuro(selectedCar.price)}. Promeni vozilo`}
                className="control-focus flex w-full min-w-0 items-center gap-2.5 rounded-lg text-left">
                <span className="h-[52px] w-16 shrink-0 overflow-hidden rounded bg-elevated">
                  {selectedCar.image
                    ? <img src={selectedCar.image} alt="" className="h-full w-full object-cover" />
                    : <span className="flex h-full items-center justify-center text-app-muted"><CarFront size={20} /></span>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium leading-tight text-app-secondary">Zamene za</span>
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="truncate text-[15px] font-bold leading-snug text-app-primary">{brandLabel(selectedCar.brand)} {modelLabel(selectedCar.model)}</span>
                    <ChevronDown size={16} className={`shrink-0 text-app-muted transition-transform ${carPickerOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </span>
                  <span className="block text-[14px] font-extrabold leading-tight text-brand-text tabular-nums">{formatEuro(selectedCar.price)}</span>
                </span>
              </button>
            </h1>
        {carPickerOpen && (
          <div className="absolute left-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] max-h-72 overflow-y-auto rounded-lg border border-surface bg-card-surface p-2 shadow-xl">
            <p className="px-2 pb-1 pt-1 text-xs font-semibold text-app-secondary dark:text-app-secondary">Moja vozila</p>
            {cars.filter(isActiveCar).map((car) => {
              const active = car.id === selectedId;
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => {
                    selectCar(car.id);
                    setCarPickerOpen(false);
                  }}
                  className={`flex w-full min-w-0 items-center gap-2.5 rounded-xl p-2 text-left transition-colors ${active ? 'bg-brand-500/10' : 'hover:bg-elevated dark:hover:bg-elevated'}`}
                >
                  <span className="h-10 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-elevated dark:bg-app">
                    {car.image && <img src={car.image} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-app-primary dark:text-app-primary">
                      {brandLabel(car.brand)} {modelLabel(car.model)} {displayValue(car.generation)}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-app-muted">{formatYear(car.year)} · {formatEuro(car.price)}</span>
                  </span>
                  {active && <Check size={16} className="flex-shrink-0 text-brand-text" />}
                </button>
              );
            })}
            {canAddCar && (
              <button
                type="button"
                onClick={() => {
                  setCarPickerOpen(false);
                  onAddCar();
                }}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-surface px-3 py-2.5 text-xs font-semibold text-brand-text transition-colors hover:bg-brand-500/5 dark:border-surface"
              >
                <Plus size={15} /> Dodaj auto
              </button>
            )}
          </div>
        )}
          </div>
          <MobilePreferences key={selectedCar.id} hasGarageCar compactTrigger triggerClassName="min-h-[44px] shrink-0 border border-surface bg-card-surface px-2.5 hover:border-brand-500/50" />
        </div>

        <div className="flex min-w-0 flex-1 items-start gap-2.5 lg:justify-end">
          <div className="min-w-0 flex-1 lg:max-w-[420px]"><FeedSearch feed={feed} /></div>
          <select value={filters.sortBy} onChange={(event) => updateFilters({ sortBy: event.target.value as SearchFilters['sortBy'] })} aria-label="Sortiraj oglase"
            className="control-focus min-h-[44px] w-[170px] shrink-0 rounded-lg border border-surface bg-card-surface px-2 text-[13px] font-semibold text-app-primary desktop:w-[200px]">
            <option value="trade">Najbliža zamena</option>
            <option value="newest">Najnoviji</option>
            <option value="price-asc">Najjeftiniji</option>
            <option value="price-desc">Najskuplji</option>
            <option value="year-desc">Mlađi auto</option>
          </select>
        </div>
      </div>

      <div role="group" aria-label="Filter po doplati" className="grid grid-cols-4 gap-1.5 lg:flex">
        {TONES.map((option) => (
          <button key={option.value} type="button" aria-pressed={tone === option.value} disabled={toneCounts[option.value] === 0} onClick={() => setToneFilter(option.value)}
            className={`flex min-h-[52px] min-w-0 flex-col items-center justify-center rounded-lg border px-1 disabled:opacity-45 lg:min-h-[44px] lg:flex-row lg:gap-1.5 lg:px-4 ${tone === option.value ? 'border-transparent bg-brand-500 text-on-accent' : 'border-surface bg-card-surface text-app-secondary'}`}>
            <span className="text-[17px] font-extrabold leading-tight tabular-nums lg:order-2 lg:text-[13px]">{toneCounts[option.value]}</span>
            <span className="whitespace-nowrap text-[11.5px] font-semibold leading-tight lg:text-[13px]">{option.label}</span>
          </button>
        ))}
      </div>

      <p className="text-[12px] text-app-muted">
        {marketplaceReady
          ? `${count} ${count === 1 ? 'oglas' : 'oglasa'}${tone === 'all' && outsidePreferenceCars.length > 0 ? ` · još ${outsidePreferenceCars.length} van tvojih uslova` : ''} · doplate su procena`
          : 'Oglasi se učitavaju…'}
      </p>
    </section>
  );
}
