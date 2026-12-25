'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, ChevronDown, X } from 'lucide-react';
import { BRAND_NAMES, CAR_BRANDS, brandLabel, modelLabel } from '@/lib/car-brands';
import { toast } from '@/lib/toast';
import { formatEuro, listingsWord } from '@/lib/cars';
import { useGarage } from '@/hooks/use-garage';
import { getSerbianPlace } from '@/lib/city-coordinates';
import { usePreferences } from '@/hooks/use-preferences';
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
const LOGO_BRANDS = [
  { key: 'Volkswagen', slug: 'volkswagen' }, { key: 'Audi', slug: 'audi' }, { key: 'BMW', slug: 'bmw' }, { key: 'Opel', slug: 'opel' },
  { key: 'Peugeot', slug: 'peugeot' }, { key: 'Renault', slug: 'renault' }, { key: 'Fiat', slug: 'fiat' }, { key: 'Ford', slug: 'ford' },
];
const TILE = 'control-focus relative flex min-h-[86px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-xs font-semibold text-app-primary transition-colors';
const CHIP = 'control-focus min-h-[44px] rounded-full border px-4 text-[14px] font-semibold transition-colors';
const chip = (on: boolean) => `${CHIP} ${on ? 'border-control bg-control text-control-foreground' : 'border-surface bg-card-surface text-app-primary hover:border-control/60 hover:bg-elevated'}`;
const FIELD = 'control-focus min-h-[48px] w-full min-w-0 rounded-xl border border-surface bg-card-surface px-3 text-[16px] text-app-primary placeholder:text-app-muted lg:min-h-[44px]';

/** The slider's last stop is no preference, not another number. */
const ANYWHERE = 400;
const DISTANCE_STEP = 25;

interface SearchPanelProps {
  id: string;
  filters: SearchFilters;
  update: (patch: Partial<SearchFilters>) => void;
  count: number;
  /** How many of those are within the chosen distance; null when none is chosen. */
  nearCount?: number | null;
  /** True when there is no car to compare against, so the doplata is missing. */
  askForCar: boolean;
  /** Value of the car offered in the swap, if any. */
  myPrice: number | null;
  onClose: () => void;
  onReset?: () => void;
  className?: string;
  /** Covers the page on wide screens too, for Svajp which has no bar to hang from. */
  overlay?: boolean;
}

/**
 * The filters behind "Pretraga i filteri": a full-screen sheet on a phone, a
 * panel under the bar on a wide screen.
 */
export default function SearchPanel({ id, filters, update, count, nearCount = null, askForCar, myPrice, onClose, onReset, className = '', overlay = false }: SearchPanelProps) {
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
    if (!phone && !overlay) return;
    const previous = document.body.style.overflow;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    sheet.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
      opener?.focus?.({ preventScroll: true });
    };
  }, [phone, overlay]);

  const modal = phone || overlay;
  useEffect(() => {
    if (!overlay) return;
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [overlay, onClose]);

  const [openRow, setOpenRow] = useState<string | null>(null);
  const { selectedCar } = useGarage();
  const { preferences, update: savePreferences, mounted: preferencesReady } = usePreferences();
  // With a garage car this question is that car's saved condition, the same
  // value "Uslovi zamene" edits. Without one it is only a price filter.
  const saved = selectedCar !== null && myPrice !== null;

  const question = myPrice === null ? 'Koliko najviše sme da vredi?' : 'Koliko možeš da doplatiš?';
  const amounts = myPrice === null ? [3000, 5000, 10000] : [0, 1000, 3000];
  // The most that may be paid on top, or the highest price; undefined = nothing in this list.
  const home = selectedCar ? getSerbianPlace(selectedCar.city) : null;
  const distance = filters.maxDistance ?? ANYWHERE;
  const distanceLabel = filters.maxDistance == null ? 'Svejedno' : `do ${filters.maxDistance} km`;
  const [pending, setPending] = useState<number | null | undefined>(undefined);
  const stored: number | null | undefined = saved
    ? preferences.tradePreference !== 'all' ? undefined
      : preferences.noTopUp ? 0 : preferences.budget || null
    : filters.priceMin !== null ? undefined
      : filters.priceMax === null ? null : filters.priceMax - (myPrice ?? 0);
  const chosen = pending !== undefined ? pending : stored;
  if (saved && chosen && !amounts.includes(chosen)) amounts.push(chosen);
  const limits = [...amounts.sort((a, b) => a - b), null];
  const limitLabel = (amount: number | null) => amount === null ? 'Svejedno' : amount === 0 ? 'Ništa' : `do ${formatEuro(amount)}`;

  async function choose(amount: number | null) {
    if (!saved) {
      update({ priceMin: null, priceMax: amount === null ? null : (myPrice ?? 0) + amount });
      return;
    }
    setPending(amount);
    const result = await savePreferences({ tradePreference: 'all', minReceived: 0, noTopUp: amount === 0, budget: amount });
    if (!result.ok) toast.error(result.message || 'Uslovi nisu sačuvani. Pokušaj ponovo.');
    setPending(undefined);
  }

  const brandValue = [filters.brand ? brandLabel(filters.brand) : null, filters.model ? modelLabel(filters.model) : null, filters.query.trim() || null].filter(Boolean).join(' ') || null;
  const bodyValue = [...BODY_PHOTOS, ...OTHER_BODIES].find(body => body.type === filters.bodyType)?.label ?? null;
  const span = (from: number | null, to: number | null, show: (value: number) => string) =>
    from === null && to === null ? null : from === null ? `do ${show(to!)}` : to === null ? `od ${show(from)}` : `${show(from)} – ${show(to)}`;

  const range = (title: string, minKey: 'priceMin' | 'yearMin' | 'displacementMin', maxKey: 'priceMax' | 'yearMax' | 'displacementMax') => (
    <div role="group" aria-label={title} className="flex items-center gap-2">
      <input type="number" inputMode="numeric" min={0} aria-label={`${title}, od`} placeholder="Od" value={filters[minKey] ?? ''} onChange={e => update({ [minKey]: number(e.target.value) })} className={FIELD} />
      <span className="text-app-muted" aria-hidden="true">–</span>
      <input type="number" inputMode="numeric" min={0} aria-label={`${title}, do`} placeholder="Do" value={filters[maxKey] ?? ''} onChange={e => update({ [maxKey]: number(e.target.value) })} className={FIELD} />
    </div>
  );

  // One line per filter: its name, what is chosen, and the choices when tapped.
  const row = (key: string, title: string, value: string | null, choices: ReactNode) => {
    const open = openRow === key;
    return (
      <div className="border-b border-surface">
        <button type="button" aria-expanded={open} onClick={() => setOpenRow(open ? null : key)} className="control-focus flex min-h-[54px] w-full items-center gap-3 rounded-lg text-left">
          <span className="shrink-0 text-[16px] font-semibold text-app-primary">{title}</span>
          <span className={`ml-auto min-w-0 truncate text-[14px] ${value ? 'font-bold text-brand-text' : 'text-app-muted'}`}>{value ?? 'Sve'}</span>
          <ChevronDown size={18} aria-hidden="true" className={`shrink-0 text-app-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && <div className="space-y-2 pb-4">{choices}</div>}
      </div>
    );
  };

  const panel = (
    <div
      id={id}
      ref={sheet}
      tabIndex={-1}
      role={modal ? 'dialog' : undefined}
      aria-modal={modal || undefined}
      aria-label="Pretraga i filteri"
      className={phone
        ? 'motion-sheet-full fixed inset-0 z-[70] flex flex-col bg-card-surface !outline-none'
        : overlay
          ? 'motion-dialog flex max-h-[85vh] w-[440px] flex-col overflow-hidden rounded-2xl border border-surface bg-card-surface shadow-2xl !outline-none'
          : `motion-dropdown flex max-h-[max(360px,calc(100vh-330px))] flex-col lg:!right-auto lg:!w-[440px] overflow-hidden rounded-2xl border border-surface bg-card-surface outline-none ${className}`}
    >
      {modal && (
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

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2">
        <div role="group" aria-label={question} className="py-4">
          <p className="mb-3 text-[18px] font-extrabold text-app-primary">{question}</p>
          <div className="grid grid-cols-2 gap-2">
            {limits.map(amount => (
              <button key={amount ?? 'any'} type="button" aria-pressed={chosen === amount} disabled={saved && !preferencesReady} onClick={() => { void choose(amount); }} className={`${chip(chosen === amount)} !rounded-xl !text-[14px] min-h-[48px]`}>{limitLabel(amount)}</button>
            ))}
          </div>
          {saved && (
            <p className="mt-2 text-[12px] text-app-muted">
              {preferences.tradePreference !== 'all' && pending === undefined
                ? 'U „Uslovi zamene“ imaš posebno pravilo za ovaj auto. Izbor ovde ga zamenjuje.'
                : 'Pamti se za ovaj auto, isto kao u „Uslovi zamene“.'}
            </p>
          )}
        </div>

        {home && (
          <div className="border-t border-surface py-4">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`${id}-distance`} className="text-[18px] font-extrabold text-app-primary">Prvo oglasi u blizini</label>
              <output htmlFor={`${id}-distance`} className={`text-[16px] font-bold tabular-nums ${filters.maxDistance == null ? 'text-app-muted' : 'text-brand-text'}`}>{distanceLabel}</output>
            </div>
            <input id={`${id}-distance`} type="range" min={DISTANCE_STEP} max={ANYWHERE} step={DISTANCE_STEP} value={distance} aria-valuetext={distanceLabel}
              onChange={e => { const km = Number(e.target.value); update({ maxDistance: km >= ANYWHERE ? null : km }); }}
              className="distance-slider mt-1" style={{ ['--fill' as string]: `${((distance - DISTANCE_STEP) / (ANYWHERE - DISTANCE_STEP)) * 100}%` }} />
            <p className="text-[12px] leading-relaxed text-app-muted">
              {nearCount === null ? `Računa se od mesta iz tvog oglasa: ${home.name}.` : nearCount === 0 ? `Nema oglasa do ${distance} km, pokazujemo dalje. Tvoje mesto: ${home.name}.` : `${nearCount} ${listingsWord(nearCount)} do ${distance} km, dalji idu posle. Tvoje mesto: ${home.name}.`}
            </p>
          </div>
        )}

        <div className="border-t border-surface">
          {row('brand', 'Marka i model', brandValue, (
            <>
              <div className="grid grid-cols-4 gap-2">
                {LOGO_BRANDS.map(({ key, slug }) => {
                  const on = filters.brand === key;
                  return (
                    <button key={key} type="button" aria-pressed={on} onClick={() => update({ brand: on ? null : key, model: null })}
                      className={`control-focus flex min-h-[68px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 text-[12px] font-semibold text-app-primary ${on ? 'border-control bg-brand-soft ring-1 ring-control' : 'border-surface bg-card-surface'}`}>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white"><img src={`/brands/${slug}.svg`} alt="" className="h-6 w-6 object-contain" /></span>
                      <span className="max-w-full truncate">{brandLabel(key)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select aria-label="Sve marke" value={filters.brand ?? ''} onChange={e => update({ brand: e.target.value || null, model: null })} className={`select-chevron ${FIELD}`}>
                  <option value="">Sve marke</option>
                  {BRAND_NAMES.map(brand => <option key={brand} value={brand}>{brandLabel(brand)}</option>)}
                </select>
                <select aria-label="Model" value={models.includes(filters.model ?? '') ? filters.model ?? '' : ''} onChange={e => update({ model: e.target.value || null })} disabled={!filters.brand} className={`${FIELD} disabled:opacity-50`}>
                  <option value="">{filters.brand ? 'Svi modeli' : 'Prvo marka'}</option>
                  {models.map(model => <option key={model} value={model}>{modelLabel(model)}</option>)}
                </select>
              </div>
              <input value={filters.query} onChange={e => update({ query: e.target.value })} aria-label="Pretraga po marki, modelu ili gradu" placeholder="Ili upiši: model, grad..." className={`select-chevron ${FIELD}`} />
            </>
          ))}

          {row('body', 'Tip vozila', bodyValue, (
            <>
              <div role="group" aria-label="Tip vozila" className="grid grid-cols-3 gap-2">
                {BODY_PHOTOS.map(({ type, label }) => {
                  const on = filters.bodyType === type;
                  return (
                    <button key={type} type="button" aria-pressed={on} onClick={() => update({ bodyType: on ? null : type })} className={`${TILE} ${on ? 'border-control bg-brand-soft ring-1 ring-control' : 'border-transparent bg-elevated'}`}>
                      <img src={`/images/body/${type.toLowerCase()}.webp`} alt="" className="h-10 w-full object-contain" />
                      <span className="max-w-full truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                {OTHER_BODIES.map(({ type, label }) => (
                  <button key={type} type="button" aria-pressed={filters.bodyType === type} onClick={() => update({ bodyType: filters.bodyType === type ? null : type })} className={chip(filters.bodyType === type)}>{label}</button>
                ))}
              </div>
            </>
          ))}

          {row('fuel', 'Gorivo', filters.fuelType ? fuelLabel(filters.fuelType) : null, (
            <div className="flex flex-wrap gap-2">
              {FUELS.map(fuel => (
                <button key={fuel} type="button" aria-pressed={filters.fuelType === fuel} onClick={() => update({ fuelType: filters.fuelType === fuel ? null : fuel })} className={chip(filters.fuelType === fuel)}>{fuelLabel(fuel)}</button>
              ))}
            </div>
          ))}

          {row('year', 'Godište', span(filters.yearMin, filters.yearMax, String), range('Godište', 'yearMin', 'yearMax'))}
          {row('price', 'Vrednost', span(filters.priceMin, filters.priceMax, formatEuro), range('Vrednost u evrima', 'priceMin', 'priceMax'))}
          {row('cc', 'Kubikaža', span(filters.displacementMin, filters.displacementMax, value => `${value} cm³`), range('Kubikaža', 'displacementMin', 'displacementMax'))}

          <button type="button" role="switch" aria-checked={filters.automaticOnly} onClick={() => update({ automaticOnly: !filters.automaticOnly })} className="control-focus flex min-h-[54px] w-full items-center justify-between rounded-lg text-left">
            <span className="text-[16px] font-semibold text-app-primary">Samo automatik</span>
            <span aria-hidden="true" className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${filters.automaticOnly ? 'bg-control' : 'bg-hover-surface'}`}>
              <span className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${filters.automaticOnly ? 'translate-x-5' : ''}`} />
            </span>
          </button>
        </div>
      </div>

      <div className={`flex shrink-0 flex-col gap-1 border-t border-surface bg-card-surface p-3 lg:px-4 ${phone ? 'safe-bottom' : ''}`}>
        <button type="button" onClick={onClose} className="btn-primary text-[16px] flex min-h-[52px] w-full items-center justify-center lg:min-h-[48px]">
          Prikaži {count} {listingsWord(count)}
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-5">
          {onReset && !modal && (
            <button type="button" onClick={onReset} className="control-focus min-h-[40px] rounded-lg text-[14px] font-semibold text-app-secondary">Poništi filtere</button>
          )}
          {askForCar && (
            <Link href="/zamena" className="control-focus flex min-h-[40px] items-center gap-2 rounded-lg text-[14px] font-semibold text-app-primary">
              Upiši svoj auto i vidi doplatu<ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  // On a phone the sheet leaves the sticky bar's stacking context to cover the menu.
  if (phone) return createPortal(panel, document.body);
  if (!overlay) return panel;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center app-scrim motion-scrim p-6" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>{panel}</div>,
    document.body,
  );
}
