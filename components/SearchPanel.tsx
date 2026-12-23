'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, Ellipsis, Search, X } from 'lucide-react';
import { BRAND_NAMES, CAR_BRANDS, brandLabel, modelLabel } from '@/lib/car-brands';
import { fuelLabel } from '@/lib/labels';
import type { SearchFilters } from '@/hooks/use-search-prefs';
import type { BodyType, FuelType } from '@/types';

const FUELS: FuelType[] = ['Diesel', 'Petrol', 'LPG', 'Hybrid', 'Electric', 'CNG'];

/** Types with a cut-out photo; the rest are chosen under "Svi filteri". */
const BODY_PHOTOS: { type: BodyType; label: string }[] = [
  { type: 'Sedan', label: 'Limuzina' },
  { type: 'Hatchback', label: 'Hečbek' },
  { type: 'Caravan', label: 'Karavan' },
  { type: 'SUV', label: 'SUV' },
  { type: 'Coupe', label: 'Kupe' },
  { type: 'MPV', label: 'Monovolumen' },
];
const OTHER_BODIES: { type: BodyType; label: string }[] = [
  { type: 'Convertible', label: 'Kabriolet' },
  { type: 'Pickup', label: 'Pickup' },
  { type: 'Van', label: 'Kombi / Dostavno' },
];
const TILE = 'control-focus relative flex min-h-[92px] w-[112px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border px-1.5 py-2 text-xs font-semibold text-app-primary transition-colors lg:w-auto';
const CHIP = 'control-focus min-h-[44px] shrink-0 rounded-lg border px-3.5 text-[13px] font-semibold transition-colors';
const chip = (on: boolean) => `${CHIP} ${on ? 'border-control bg-control text-control-foreground' : 'border-surface bg-card-surface text-app-primary hover:border-control/60 hover:bg-elevated'}`;
const FIELD = 'control-focus min-h-[44px] w-full min-w-0 rounded-lg border border-surface bg-card-surface px-3 text-[16px] text-app-primary placeholder:text-app-muted';
const TITLE = 'mb-2 text-[13px] font-bold text-app-primary';
const LINK = 'control-focus flex min-h-[40px] items-center gap-2 rounded-lg text-[13px] font-semibold';

interface SearchPanelProps {
  id: string;
  filters: SearchFilters;
  update: (patch: Partial<SearchFilters>) => void;
  count: number;
  /** True when there is no car to compare against, so the doplata is missing. */
  askForCar: boolean;
  onClose: () => void;
  onReset?: () => void;
  className?: string;
}

/** The quick filters that unfold under "Pretraga i filteri" on a phone. */
export default function SearchPanel({ id, filters, update, count, askForCar, onClose, onReset, className = '' }: SearchPanelProps) {
  const number = (raw: string) => (raw === '' ? null : Math.max(0, Number(raw)));
  const models = filters.brand ? CAR_BRANDS[filters.brand] ?? [] : [];
  const otherSelected = OTHER_BODIES.some(body => body.type === filters.bodyType);
  const [othersOpen, setOthersOpen] = useState(otherSelected);
  // Open already when something inside is set, so an active filter is never hidden.
  const [moreOpen, setMoreOpen] = useState(() => [filters.brand, filters.yearMin, filters.yearMax, filters.displacementMin, filters.displacementMax].some(value => value != null));
  const range = (title: string, minKey: 'yearMin' | 'displacementMin', maxKey: 'yearMax' | 'displacementMax') => (
    <div role="group" aria-label={title}>
      <p className={TITLE}>{title}</p>
      <div className="flex items-center gap-2">
        <input type="number" inputMode="numeric" min={0} aria-label={`${title}, od`} placeholder="Od" value={filters[minKey] ?? ''} onChange={e => update({ [minKey]: number(e.target.value) })} className={FIELD} />
        <span className="text-app-muted" aria-hidden="true">–</span>
        <input type="number" inputMode="numeric" min={0} aria-label={`${title}, do`} placeholder="Do" value={filters[maxKey] ?? ''} onChange={e => update({ [maxKey]: number(e.target.value) })} className={FIELD} />
      </div>
    </div>
  );

  return (
    <div id={id} className={`flex max-h-[65vh] flex-col overflow-hidden rounded-xl border border-surface bg-card-surface ${className}`}>
      <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-3 lg:p-5">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-muted" aria-hidden="true" />
          <input value={filters.query} onChange={e => update({ query: e.target.value })} aria-label="Pretraga po marki, modelu ili gradu" placeholder="Marka, model, grad..." className={`${FIELD} !bg-elevated !pl-10 !pr-10`} />
          {filters.query && (
            <button type="button" onClick={() => update({ query: '' })} aria-label="Obriši pretragu" className="control-focus absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-app-muted">
              <X size={15} />
            </button>
          )}
        </div>

        <div>
          <p className={TITLE} aria-hidden="true">Tip vozila</p>
          <div role="group" aria-label="Tip vozila" className="scrollbar-hide -mx-3 flex gap-2 overflow-x-auto overscroll-x-contain px-3 py-0.5 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
            {BODY_PHOTOS.map(({ type, label }) => {
              const on = filters.bodyType === type;
              return (
                <button key={type} type="button" aria-pressed={on} onClick={() => update({ bodyType: on ? null : type })} className={`${TILE} ${on ? 'border-control bg-brand-soft ring-1 ring-control' : 'border-surface bg-elevated hover:border-control/60'}`}>
                  {on && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-control text-control-foreground" aria-hidden="true"><Check size={10} strokeWidth={3} /></span>}
                  <img src={`/images/body/${type.toLowerCase()}.webp`} alt="" className="h-12 w-full object-contain" />
                  {label}
                </button>
              );
            })}
            <button type="button" aria-expanded={othersOpen} onClick={() => setOthersOpen(open => !open)} className={`${TILE} bg-card-surface hover:border-control/60 ${otherSelected ? 'border-control ring-1 ring-control' : 'border-surface'}`}>
              <span className="flex h-12 items-center text-app-muted" aria-hidden="true"><Ellipsis size={24} /></span>
              Ostali tipovi
            </button>
          </div>
          {othersOpen && (
            <div className="mt-2 flex flex-wrap gap-2">
              {OTHER_BODIES.map(({ type, label }) => (
                <button key={type} type="button" aria-pressed={filters.bodyType === type} onClick={() => update({ bodyType: filters.bodyType === type ? null : type })} className={chip(filters.bodyType === type)}>{label}</button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8 lg:space-y-0">
          <div role="group" aria-label="Cena u evrima">
            <p className={TITLE}>Cena (€)</p>
            <div className="flex items-center gap-2">
              <input type="number" inputMode="numeric" min={0} aria-label="Cena od" placeholder="Od" value={filters.priceMin ?? ''} onChange={e => update({ priceMin: number(e.target.value) })} className={FIELD} />
              <span className="text-app-muted" aria-hidden="true">–</span>
              <input type="number" inputMode="numeric" min={0} aria-label="Cena do" placeholder="Do" value={filters.priceMax ?? ''} onChange={e => update({ priceMax: number(e.target.value) })} className={FIELD} />
            </div>
          </div>

          <div role="group" aria-label="Gorivo i menjač" className="min-w-0">
            <p className={TITLE}>Gorivo i menjač</p>
            <div className="scrollbar-hide -mx-3 flex items-center gap-2 overflow-x-auto px-3 py-0.5 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
              <button type="button" aria-pressed={filters.automaticOnly} onClick={() => update({ automaticOnly: !filters.automaticOnly })} className={chip(filters.automaticOnly)}>Automatik</button>
              <span className="mx-1 h-6 w-px shrink-0 border-l border-surface" aria-hidden="true" />
              {FUELS.map(fuel => (
                <button key={fuel} type="button" aria-pressed={filters.fuelType === fuel} onClick={() => update({ fuelType: filters.fuelType === fuel ? null : fuel })} className={chip(filters.fuelType === fuel)}>{fuelLabel(fuel)}</button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen(open => !open)} className={`${LINK} text-app-primary`}>
            Još filtera: marka, godište, kubikaža
            <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
          </button>
          {moreOpen && (
            <div className="mt-3 space-y-5 lg:grid lg:grid-cols-4 lg:items-end lg:gap-6 lg:space-y-0">
              <div className="grid grid-cols-2 gap-2 lg:col-span-2 lg:gap-6">
                <label className="min-w-0">
                  <span className={`block ${TITLE}`}>Marka</span>
                  <select value={filters.brand ?? ''} onChange={e => update({ brand: e.target.value || null, model: null })} className={FIELD}>
                    <option value="">Sve marke</option>
                    {BRAND_NAMES.map(brand => <option key={brand} value={brand}>{brandLabel(brand)}</option>)}
                  </select>
                </label>
                <label className="min-w-0">
                  <span className={`block ${TITLE}`}>Model</span>
                  <select value={models.includes(filters.model ?? '') ? filters.model ?? '' : ''} onChange={e => update({ model: e.target.value || null })} disabled={!filters.brand} className={`${FIELD} disabled:opacity-50`}>
                    <option value="">{filters.brand ? 'Svi modeli' : 'Prvo marka'}</option>
                    {models.map(model => <option key={model} value={model}>{modelLabel(model)}</option>)}
                  </select>
                </label>
              </div>
              {range('Godište', 'yearMin', 'yearMax')}
              {range('Kubikaža (cm³)', 'displacementMin', 'displacementMax')}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-1 border-t border-surface bg-elevated p-3 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-6 lg:px-5">
        <button type="button" onClick={onClose} className="btn-primary flex min-h-[48px] w-full items-center justify-center text-[15px] lg:w-[240px]">
          Prikaži {count} {count % 10 === 1 && count % 100 !== 11 ? 'oglas' : 'oglasa'}
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-5 lg:justify-start">
          {onReset && (
            <button type="button" onClick={onReset} className={`${LINK} text-app-secondary`}>Poništi filtere</button>
          )}
          {askForCar && (
            <Link href="/zamena" className={`${LINK} text-app-primary`}>
              Upiši svoj auto i vidi doplatu<ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
