'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, Check, Search, X } from 'lucide-react';
import { BRAND_NAMES, CAR_BRANDS, brandLabel, modelLabel } from '@/lib/car-brands';
import { fuelLabel } from '@/lib/labels';
import type { SearchFilters } from '@/hooks/use-search-prefs';
import type { BodyType, FuelType } from '@/types';

const FUELS: FuelType[] = ['Diesel', 'Petrol', 'LPG', 'Hybrid', 'Electric', 'CNG'];

/** Types with a cut-out photo; the rest are chosen without one. */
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
const TILE = 'control-focus relative flex min-h-[86px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-xs font-semibold text-app-primary transition-colors';
const CHIP = 'control-focus min-h-[44px] rounded-full border px-4 text-[13px] font-semibold transition-colors';
const chip = (on: boolean) => `${CHIP} ${on ? 'border-control bg-control text-control-foreground' : 'border-surface bg-card-surface text-app-primary hover:border-control/60 hover:bg-elevated'}`;
const FIELD = 'control-focus min-h-[48px] w-full min-w-0 rounded-xl border border-surface bg-card-surface px-3 text-[16px] text-app-primary placeholder:text-app-muted lg:min-h-[44px]';
const TITLE = 'mb-2 text-[14px] font-bold text-app-primary';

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

/**
 * The filters behind "Pretraga i filteri": a full-screen sheet on a phone, a
 * panel under the bar on a wide screen.
 */
export default function SearchPanel({ id, filters, update, count, askForCar, onClose, onReset, className = '' }: SearchPanelProps) {
  const number = (raw: string) => (raw === '' ? null : Math.max(0, Number(raw)));
  const models = filters.brand ? CAR_BRANDS[filters.brand] ?? [] : [];
  // Only ever rendered after a click, so the window is there to measure.
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const change = () => setPhone(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    if (!phone) return;
    const previous = document.body.style.overflow;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    sheet.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      opener?.focus?.({ preventScroll: true });
    };
  }, [phone]);

  const range = (title: string, minKey: 'priceMin' | 'yearMin' | 'displacementMin', maxKey: 'priceMax' | 'yearMax' | 'displacementMax') => (
    <div role="group" aria-label={title} className="min-w-0">
      <p className={TITLE}>{title}</p>
      <div className="flex items-center gap-2">
        <input type="number" inputMode="numeric" min={0} aria-label={`${title}, od`} placeholder="Od" value={filters[minKey] ?? ''} onChange={e => update({ [minKey]: number(e.target.value) })} className={FIELD} />
        <span className="text-app-muted" aria-hidden="true">–</span>
        <input type="number" inputMode="numeric" min={0} aria-label={`${title}, do`} placeholder="Do" value={filters[maxKey] ?? ''} onChange={e => update({ [maxKey]: number(e.target.value) })} className={FIELD} />
      </div>
    </div>
  );

  const panel = (
    <div
      id={id}
      ref={sheet}
      tabIndex={-1}
      role={phone ? 'dialog' : undefined}
      aria-modal={phone || undefined}
      aria-label="Pretraga i filteri"
      className={phone
        ? 'fixed inset-0 z-[70] flex flex-col bg-card-surface outline-none'
        : `flex max-h-[max(360px,calc(100vh-330px))] flex-col overflow-hidden rounded-2xl border border-surface bg-card-surface outline-none ${className}`}
    >
      {phone && (
        <div className="safe-top shrink-0 bg-brand-dark">
          <div className="flex min-h-[60px] items-center gap-2 px-4">
            <h2 className="mr-auto text-lg font-extrabold text-brand-dark-primary">Filteri</h2>
            {onReset && (
              <button type="button" onClick={onReset} className="control-focus min-h-[44px] rounded-lg px-3 text-[14px] font-semibold text-brand-500">Poništi sve</button>
            )}
            <button type="button" onClick={onClose} aria-label="Zatvori filtere" className="control-focus flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-brand-dark-primary">
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 lg:p-5">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-5">
          <div className="relative lg:col-span-2 lg:self-end">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-muted" aria-hidden="true" />
            <input value={filters.query} onChange={e => update({ query: e.target.value })} aria-label="Pretraga po marki, modelu ili gradu" placeholder="Marka, model, grad..." className={`${FIELD} !bg-elevated !pl-11 !pr-11`} />
            {filters.query && (
              <button type="button" onClick={() => update({ query: '' })} aria-label="Obriši pretragu" className="control-focus absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-app-muted">
                <X size={16} />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-2 lg:gap-5">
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

          <div className="lg:col-span-4">
            <p className={TITLE} aria-hidden="true">Tip vozila</p>
            <div role="group" aria-label="Tip vozila" className="grid grid-cols-3 gap-2 lg:grid-cols-6">
              {BODY_PHOTOS.map(({ type, label }) => {
                const on = filters.bodyType === type;
                return (
                  <button key={type} type="button" aria-pressed={on} onClick={() => update({ bodyType: on ? null : type })} className={`${TILE} ${on ? 'border-control bg-brand-soft ring-1 ring-control' : 'border-surface bg-elevated hover:border-control/60'}`}>
                    {on && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-control text-control-foreground" aria-hidden="true"><Check size={10} strokeWidth={3} /></span>}
                    <img src={`/images/body/${type.toLowerCase()}.webp`} alt="" className="h-11 w-full object-contain" />
                    <span className="max-w-full truncate">{label}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {OTHER_BODIES.map(({ type, label }) => (
                <button key={type} type="button" aria-pressed={filters.bodyType === type} onClick={() => update({ bodyType: filters.bodyType === type ? null : type })} className={chip(filters.bodyType === type)}>{label}</button>
              ))}
            </div>
          </div>

          {range('Cena (€)', 'priceMin', 'priceMax')}
          {range('Godište', 'yearMin', 'yearMax')}
          {range('Kubikaža (cm³)', 'displacementMin', 'displacementMax')}

          <div>
            <p className={TITLE} aria-hidden="true">Menjač</p>
            <div role="group" aria-label="Menjač" className="grid grid-cols-2 gap-1 rounded-xl bg-elevated p-1">
              {[{ on: false, label: 'Svi' }, { on: true, label: 'Automatik' }].map(option => (
                <button key={option.label} type="button" aria-pressed={filters.automaticOnly === option.on} onClick={() => update({ automaticOnly: option.on })}
                  className={`control-focus min-h-[40px] rounded-lg text-[13px] font-semibold lg:min-h-[36px] ${filters.automaticOnly === option.on ? 'bg-control text-control-foreground' : 'text-app-secondary'}`}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div role="group" aria-label="Gorivo" className="min-w-0 lg:col-span-4">
            <p className={TITLE}>Gorivo</p>
            <div className="flex flex-wrap gap-2">
              {FUELS.map(fuel => (
                <button key={fuel} type="button" aria-pressed={filters.fuelType === fuel} onClick={() => update({ fuelType: filters.fuelType === fuel ? null : fuel })} className={chip(filters.fuelType === fuel)}>{fuelLabel(fuel)}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={`flex shrink-0 flex-col gap-1 border-t border-surface bg-card-surface p-3 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-6 lg:px-5 ${phone ? 'safe-bottom' : ''}`}>
        <button type="button" onClick={onClose} className="btn-primary flex min-h-[52px] w-full items-center justify-center text-[16px] lg:min-h-[48px] lg:w-[240px]">
          Prikaži {count} {count % 10 === 1 && count % 100 !== 11 ? 'oglas' : 'oglasa'}
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-5 lg:justify-start">
          {onReset && !phone && (
            <button type="button" onClick={onReset} className="control-focus min-h-[40px] rounded-lg text-[13px] font-semibold text-app-secondary">Poništi filtere</button>
          )}
          {askForCar && (
            <Link href="/zamena" className="control-focus flex min-h-[40px] items-center gap-2 rounded-lg text-[13px] font-semibold text-app-primary">
              Upiši svoj auto i vidi doplatu<ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  // On a phone the sheet leaves the sticky bar's stacking context to cover the menu.
  return phone ? createPortal(panel, document.body) : panel;
}
