'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CarFront, Check, ChevronDown, ChevronRight, Plus, UserRoundSearch } from 'lucide-react';
import { MobilePreferences } from '@/components/MobilePreferences';
import { ViewSwitch } from '@/components/feed/ViewSwitch';
import { FeedSearch } from '@/components/feed/FeedSearch';
import type { FeedState } from '@/components/feed/use-feed-state';
import { isActiveCar } from '@/hooks/use-garage';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import { formatEuro, formatYear, listingsWord } from '@/lib/cars';
import { displayValue } from '@/lib/car-row';
import { setWhatIf } from '@/lib/guest-car';
import { findSeekers, ownersWord } from '@/lib/swap-seekers';
import { useSwapSeekers } from '@/hooks/use-swap-seekers';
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
  const { rows: seekerRows } = useSwapSeekers();
  const seekers = useMemo(
    () => (selectedCar && seekerRows ? findSeekers(selectedCar, selectedCar.bodyType ?? null, feed.marketplaceCars, seekerRows, feed.userId).length : 0),
    [selectedCar, seekerRows, feed.marketplaceCars, feed.userId],
  );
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
    <>
    <section className={`relative border-b border-brand-dark bg-brand-dark bg-[radial-gradient(120%_140%_at_0%_0%,rgba(255,255,255,0.07),transparent_55%)] ${carPickerOpen ? 'z-40' : ''}`} aria-label="Tvoj auto za zamenu">
      <div className="app-container flex min-w-0 flex-col gap-4 pb-10 pt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:pb-12 lg:pt-7">
        <div className="relative flex min-w-0 items-center gap-3 lg:gap-6">
          <div className="min-w-0 flex-1 lg:relative lg:flex-none lg:max-w-[min(440px,100%)]" ref={carPickerRef}>
            <h1 className="min-w-0">
              <button type="button" onClick={() => setCarPickerOpen((open) => !open)} aria-expanded={carPickerOpen}
                aria-label={`Zamene za ${brandLabel(selectedCar.brand)} ${modelLabel(selectedCar.model)}, ${formatEuro(selectedCar.price)}. Promeni vozilo`}
                className="control-focus flex w-full min-w-0 items-center gap-3 rounded-xl text-left lg:gap-5">
                <span className="h-[84px] w-24 shrink-0 overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/15 lg:h-[120px] lg:w-44">
                  {selectedCar.image
                    ? <img src={selectedCar.image} alt="" className="h-full w-full object-cover" />
                    : <span className="flex h-full items-center justify-center text-brand-dark-secondary"><CarFront size={28} /></span>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium leading-tight text-brand-dark-secondary lg:text-[14px]">Zamene za tvoj</span>
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="truncate text-[18px] font-extrabold leading-snug text-brand-dark-primary lg:text-[28px]">{brandLabel(selectedCar.brand)} {modelLabel(selectedCar.model)}</span>
                    <ChevronDown size={18} className={`shrink-0 text-brand-dark-secondary transition-transform ${carPickerOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </span>
                  <span className="flex min-h-[36px] items-center text-[24px] font-extrabold leading-tight text-brand-500 tabular-nums lg:block lg:min-h-0 lg:text-[36px]">{formatEuro(selectedCar.price)}</span>
                </span>
              </button>
            </h1>
        {carPickerOpen && (
          <div className="motion-dropdown absolute left-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] max-h-72 overflow-y-auto rounded-lg border border-surface bg-card-surface p-2 shadow-xl">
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
          <MobilePreferences key={selectedCar.id} hasGarageCar compactTrigger triggerClassName="absolute bottom-0 right-0 min-h-[36px] shrink-0 border !border-white/20 !bg-white/10 px-2.5 !text-brand-dark-primary lg:static lg:min-h-[44px] [&_*]:!text-brand-dark-primary" />
        </div>

        <div role="group" aria-label="Filter po doplati" className="grid grid-cols-4 gap-2 lg:w-[430px] lg:shrink-0 desktop:w-[520px]">
          {TONES.map((option) => (
            <button key={option.value} type="button" aria-pressed={tone === option.value} disabled={toneCounts[option.value] === 0} onClick={() => setToneFilter(option.value)}
              className={`control-focus flex min-h-[60px] min-w-0 flex-col items-center justify-center rounded-xl border px-1 transition-[background-color,scale] disabled:opacity-40 lg:min-h-[84px] ${tone === option.value ? 'border-transparent bg-brand-500 text-on-accent shadow-lg shadow-black/30' : 'border-white/10 bg-white/[0.07] text-brand-dark-primary hover:bg-white/[0.12]'}`}>
              <span className="text-[22px] font-extrabold leading-tight tabular-nums lg:text-[32px]">{toneCounts[option.value]}</span>
              <span className="whitespace-nowrap text-[11.5px] font-semibold leading-tight lg:text-[13px]">{option.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>

    <div className="app-container relative z-30 -mt-6 flex min-w-0 flex-col gap-2.5">
      <div className="relative flex min-w-0 flex-wrap items-start gap-2 rounded-2xl border border-surface bg-card-surface p-2 shadow-lg shadow-black/10">
        <div className="contents lg:block lg:min-w-0 lg:flex-1"><FeedSearch feed={feed} /></div>
        <select value={filters.sortBy} onChange={(event) => updateFilters({ sortBy: event.target.value as SearchFilters['sortBy'] })} aria-label="Sortiraj oglase"
          className="control-focus min-h-[44px] w-[170px] shrink-0 rounded-lg border border-surface bg-card-surface px-2 text-[13px] font-semibold text-app-primary lg:w-[220px]">
          <option value="trade">Najbliža zamena</option>
          <option value="newest">Najnoviji</option>
          <option value="price-asc">Najjeftiniji</option>
          <option value="price-desc">Najskuplji</option>
          <option value="year-desc">Mlađi auto</option>
        </select>
      </div>

      {seekers > 0 && (
        <Link href="/zamena?prikaz=traze" onClick={() => setWhatIf(false)} className="control-focus flex min-h-[48px] items-center gap-2.5 rounded-xl border border-brand-500/40 bg-brand-500/10 px-3.5 text-[14px] text-app-primary transition-colors hover:bg-brand-500/15">
          <UserRoundSearch size={19} className="shrink-0 text-brand-text" aria-hidden="true" />
          <span className="min-w-0 flex-1 leading-snug"><strong>{seekers} {ownersWord(seekers)}</strong> auto kao tvoj</span>
          <ChevronRight size={18} className="shrink-0 text-app-muted" aria-hidden="true" />
        </Link>
      )}

      <div className="flex items-center justify-between gap-3">
      <p className="min-w-0 text-[12px] leading-snug text-app-muted">
        {marketplaceReady
          ? `${count} ${listingsWord(count)}${tone === 'all' && outsidePreferenceCars.length > 0 ? ` · još ${outsidePreferenceCars.length} van tvojih uslova` : ''} · doplate su procena`
          : 'Oglasi se učitavaju…'}
      </p>
      <ViewSwitch />
      </div>
    </div>
    </>
  );
}
