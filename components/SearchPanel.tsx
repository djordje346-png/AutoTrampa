'use client';

import Link from 'next/link';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { BODY_TYPES } from '@/lib/body-types';
import { fuelLabel } from '@/lib/labels';
import type { SearchFilters } from '@/hooks/use-search-prefs';
import type { FuelType } from '@/types';

const FUELS: FuelType[] = ['Diesel', 'Petrol', 'LPG', 'Hybrid', 'Electric', 'CNG'];

const CHIP = 'control-focus min-h-[40px] shrink-0 rounded-full border px-4 text-[13px] font-semibold transition-colors';
const chip = (on: boolean) => `${CHIP} ${on ? 'border-control bg-control text-control-foreground' : 'border-surface bg-card-surface text-app-secondary'}`;
const FIELD = 'control-focus min-h-[44px] w-full min-w-0 rounded-lg border border-surface bg-card-surface px-3 text-[16px] text-app-primary placeholder:text-app-muted';
const TITLE = 'mb-1.5 text-[13px] font-bold text-app-primary';
const ROW = 'scrollbar-hide -mx-3 flex gap-2 overflow-x-auto px-3 py-0.5 lg:flex-wrap';

interface SearchPanelProps {
  id: string;
  filters: SearchFilters;
  update: (patch: Partial<SearchFilters>) => void;
  count: number;
  /** True when there is no car to compare against, so the doplata is missing. */
  askForCar: boolean;
  onAllFilters: () => void;
  onClose: () => void;
  onReset?: () => void;
  className?: string;
}

/** The quick filters that unfold under "Pretraga i filteri" on a phone. */
export default function SearchPanel({ id, filters, update, count, askForCar, onAllFilters, onClose, onReset, className = '' }: SearchPanelProps) {
  const euros = (raw: string) => (raw === '' ? null : Math.max(0, Number(raw)));

  return (
    <div id={id} className={`max-h-[65vh] space-y-4 overflow-y-auto overscroll-contain rounded-xl border border-surface bg-elevated p-3 lg:grid lg:grid-cols-[300px_1fr] lg:gap-x-6 lg:gap-y-4 lg:space-y-0 lg:p-4 ${className}`}>
      <div className="relative lg:col-span-2">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-muted" aria-hidden="true" />
        <input value={filters.query} onChange={e => update({ query: e.target.value })} aria-label="Pretraga po marki, modelu ili gradu" placeholder="Marka, model, grad..." className={`${FIELD} !pl-10 !pr-10`} />
        {filters.query && (
          <button type="button" onClick={() => update({ query: '' })} aria-label="Obriši pretragu" className="control-focus absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-app-muted">
            <X size={15} />
          </button>
        )}
      </div>

      <div role="group" aria-label="Tip vozila" className="min-w-0 lg:col-span-2">
        <p className={TITLE}>Tip vozila</p>
        <div className={ROW}>
          {BODY_TYPES.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={filters.bodyType === value} onClick={() => update({ bodyType: filters.bodyType === value ? null : value })} className={chip(filters.bodyType === value)}>{label}</button>
          ))}
        </div>
      </div>

      <div role="group" aria-label="Cena u evrima">
        <p className={TITLE}>Cena (€)</p>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" inputMode="numeric" min={0} aria-label="Cena od" placeholder="Od" value={filters.priceMin ?? ''} onChange={e => update({ priceMin: euros(e.target.value) })} className={FIELD} />
          <input type="number" inputMode="numeric" min={0} aria-label="Cena do" placeholder="Do" value={filters.priceMax ?? ''} onChange={e => update({ priceMax: euros(e.target.value) })} className={FIELD} />
        </div>
      </div>

      <div role="group" aria-label="Gorivo i menjač" className="min-w-0">
        <p className={TITLE}>Gorivo i menjač</p>
        <div className={ROW}>
          <button type="button" aria-pressed={filters.automaticOnly} onClick={() => update({ automaticOnly: !filters.automaticOnly })} className={chip(filters.automaticOnly)}>Automatik</button>
          {FUELS.map(fuel => (
            <button key={fuel} type="button" aria-pressed={filters.fuelType === fuel} onClick={() => update({ fuelType: filters.fuelType === fuel ? null : fuel })} className={chip(filters.fuelType === fuel)}>{fuelLabel(fuel)}</button>
          ))}
        </div>
      </div>

      <button type="button" onClick={onAllFilters} className="control-focus flex min-h-[40px] items-center gap-2 rounded-lg text-[13px] font-semibold text-app-primary lg:self-center">
        <SlidersHorizontal size={15} aria-hidden="true" />
        Svi filteri: marka, godište, kubikaža
      </button>

      <div className="space-y-2 lg:flex lg:flex-row-reverse lg:items-center lg:gap-3 lg:space-y-0">
        <button type="button" onClick={onClose} className="btn-primary flex min-h-[48px] w-full items-center justify-center text-[15px] lg:w-[260px]">
          Prikaži {count} {count % 10 === 1 && count % 100 !== 11 ? 'oglas' : 'oglasa'}
        </button>
        {onReset && (
          <button type="button" onClick={onReset} className="control-focus flex min-h-[40px] w-full items-center justify-center rounded-lg text-[13px] font-semibold text-app-secondary lg:w-auto lg:px-3">Poništi filtere</button>
        )}
        {askForCar && (
          <Link href="/zamena" className="control-focus flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold text-app-primary">
            Upiši svoj auto i vidi doplatu<ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
