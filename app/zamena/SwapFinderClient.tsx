'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronDown, Pencil, Search, UserRoundSearch } from 'lucide-react';
import { BRAND_NAMES, CAR_BRANDS, brandLabel, modelFamily, modelLabel, sameBrand } from '@/lib/car-brands';
import { formatEuro, listingsWord } from '@/lib/cars';
import { getTradeLabel } from '@/lib/trade';
import { findSeekers, likelyBody, ownersWord, similarBand, type Seeker } from '@/lib/swap-seekers';
import { useSwapSeekers } from '@/hooks/use-swap-seekers';
import { realFirst } from '@/lib/listing-ranking';
import { guestCarStore, isWhatIf, setWhatIf, type GuestCar } from '@/lib/guest-car';
import { usePersistentStore } from '@/lib/persistent-store';
import { useMarketplace } from '@/hooks/use-marketplace';
import { useGarage } from '@/hooks/use-garage';
import { useAuth } from '@/hooks/use-auth';
import MarketplaceV13Card from '@/components/MarketplaceV13Card';
import type { BodyType, Car } from '@/types';
import { BODY_LABELS } from '@/lib/labels';

type Group = 'similar' | 'receive' | 'pay';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => CURRENT_YEAR - i);
const PAY_LIMITS = [2000, 5000, 10000, null] as const;
const PAGE = 12;
/** The body styles people actually ask for in a swap; the rest stay under "Bilo šta". */
const WANTED: BodyType[] = ['SUV', 'Caravan', 'Sedan', 'Hatchback', 'MPV'];

/** More than 15 % above the most expensive similar listing reads as wishful. */
function overpriced(value: number, hint: { max: number } | null) {
  return !!hint && value > hint.max * 1.15;
}

function groupOf(diff: number, band: number): Group {
  if (Math.abs(diff) <= band) return 'similar';
  return diff < 0 ? 'receive' : 'pay';
}

// Each group wears the colour its doplata badges use: blue even, green you receive, red you pay.
const GROUPS: { key: Group; label: string; hint: string; icon: typeof ArrowLeftRight; on: string; tone: string }[] = [
  { key: 'similar', label: 'Slična vrednost', hint: 'Ravna zamena ili mala doplata', icon: ArrowLeftRight, on: 'border-tone-info bg-tone-info-surface', tone: 'text-tone-info' },
  { key: 'receive', label: 'Doplata tebi', hint: 'Jeftiniji auto, razliku dobijaš ti', icon: ArrowDownLeft, on: 'border-tone-positive bg-tone-positive-surface', tone: 'text-tone-positive' },
  { key: 'pay', label: 'Doplaćuješ', hint: 'Skuplji auto, razliku dodaješ ti', icon: ArrowUpRight, on: 'border-tone-negative bg-tone-negative-surface', tone: 'text-tone-negative' },
];

export default function SwapFinderClient() {
  const [guest, guestReady] = usePersistentStore(guestCarStore);
  const { selectedCar, mounted: garageReady } = useGarage();
  const { userId } = useAuth();
  const { cars, ready: carsReady } = useMarketplace();

  // Two questions about the same car: what it gets me, and who is after it.
  const { rows: seekerRows, available: seekersAvailable } = useSwapSeekers();
  const [askedView, setAskedView] = useState<'dobijam' | 'traze'>('dobijam');
  const [bodyChoice, setBodyChoice] = useState<BodyType | null>(null);
  const view = seekersAvailable ? askedView : 'dobijam';

  const [editing, setEditing] = useState(false);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [group, setGroup] = useState<Group>('similar');
  const [payLimit, setPayLimit] = useState<number | null>(5000);
  const [shown, setShown] = useState(PAGE);
  const [wanted, setWanted] = useState<BodyType | null>(null);
  const [unknownValue, setUnknownValue] = useState(false);
  const [whatIf, setWhatIfState] = useState(false);
  useEffect(() => setWhatIfState(isWhatIf()), []);

  // Arriving from the landing form with "Ne znam koliko vredi": open the form
  // with brand, model and year filled in and the value help already showing.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('prikaz') === 'traze') setAskedView('traze');
    const b = q.get('marka');
    if (!b) return;
    setBrand(b);
    setModel(q.get('model') ?? '');
    setYear(q.get('god') ?? '');
    setPrice('');
    setUnknownValue(q.get('nepoznata') === '1');
    setEditing(true);
    window.history.replaceState(null, '', '/zamena');
  }, []);

  // The garage car, as everywhere else on the site, unless another one was
  // described here in this tab. Visitors without a garage car get what they typed.
  const garage: GuestCar | null = useMemo(
    () => (selectedCar ? { brand: selectedCar.brand, model: selectedCar.model, year: selectedCar.year, price: selectedCar.price } : null),
    [selectedCar],
  );
  const usingTyped = Boolean(guest && (whatIf || !garage));
  const myCar = usingTyped ? guest : garage;
  const showForm = guestReady && garageReady && (editing || !myCar);

  // Fill the form from whatever we are comparing against when it opens.
  useEffect(() => {
    if (!showForm || !myCar || brand) return;
    setBrand(myCar.brand);
    setModel(myCar.model);
    setYear(myCar.year ? String(myCar.year) : '');
    setPrice(String(myCar.price));
    // Only when the form opens, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showForm]);

  const models = brand ? CAR_BRANDS[brand] ?? [] : [];

  // A price hint from listings of the same model, so "how much is it worth" is not a blind guess.
  const hintFor = (b: string, m: string, y: number | null) => {
    if (!b || !m) return null;
    const family = modelFamily(b, m);
    const near = (c: Car) => c.price > 0 && sameBrand(c.brand, b) && (!y || !c.year || Math.abs(c.year - y) <= 3);
    const same = cars.filter((c) => near(c) && modelFamily(c.brand, c.model) === family).map((c) => c.price).sort((a, z) => a - z);
    if (same.length < 2) return null;
    const half = Math.floor(same.length / 2);
    const mid = same.length % 2 ? same[half] : (same[half - 1] + same[half]) / 2;
    return { min: same[0], max: same[same.length - 1], mid: Math.round(mid / 100) * 100, count: same.length };
  };
  const hint = useMemo(() => hintFor(brand, model, Number(year) || null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cars, brand, model, year]);
  const savedHint = useMemo(() => (myCar ? hintFor(myCar.brand, myCar.model, myCar.year) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cars, myCar?.brand, myCar?.model, myCar?.year]);
  const typedValue = Number(price) || 0;
  // When the model itself has too few listings: the same make from those years,
  // as a rough range only (never prefilled, models differ too much).
  const brandRange = useMemo(() => {
    if (hint || !brand) return null;
    const y = Number(year) || null;
    const prices = cars
      .filter((c) => c.price > 0 && sameBrand(c.brand, brand) && (!y || !c.year || Math.abs(c.year - y) <= 3))
      .map((c) => c.price)
      .sort((a, z) => a - z);
    return prices.length >= 3 ? { min: prices[0], max: prices[prices.length - 1], count: prices.length } : null;
  }, [cars, hint, brand, year]);

  // Arriving with "Ne znam": take the estimate as soon as there is one, unless a value was typed.
  useEffect(() => {
    if (unknownValue && hint && !price) setPrice(String(hint.mid));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unknownValue, hint]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(price.replace(/[^\d]/g, ''));
    if (!brand || !model) return setError('Izaberi marku i model.');
    if (!value || value < 300) return setError('Upiši koliko otprilike vredi tvoj auto, u evrima.');
    setError(null);
    guestCarStore.set({ brand, model, year: Number(year) || null, price: value });
    setWhatIf(Boolean(garage));
    setWhatIfState(Boolean(garage));
    setEditing(false);
    setBodyChoice(null);
    setGroup('similar');
    setShown(PAGE);
  }

  const results = useMemo(() => {
    const empty = { similar: [] as Car[], receive: [] as Car[], pay: [] as Car[] };
    if (!myCar) return empty;
    const band = similarBand(myCar.price);
    for (const car of cars) {
      if (userId && car.ownerId === userId) continue;
      if (car.status && car.status !== 'active') continue;
      if (wanted && car.bodyType !== wanted) continue;
      empty[groupOf(car.price - myCar.price, band)].push(car);
    }
    const byGap = (a: Car, b: Car) => Math.abs(a.price - myCar.price) - Math.abs(b.price - myCar.price);
    empty.similar.sort(byGap);
    empty.receive.sort(byGap);
    empty.pay.sort(byGap);
    return empty;
  }, [cars, myCar, userId, wanted]);

  const myBody = usingTyped ? bodyChoice ?? (myCar ? likelyBody(myCar.brand, myCar.model, cars) : null) : selectedCar?.bodyType ?? null;
  const seekers = useMemo(
    () => (myCar && seekerRows ? findSeekers(myCar, myBody, cars, seekerRows, userId) : []),
    [myCar, myBody, cars, seekerRows, userId],
  );

  function show(next: 'dobijam' | 'traze') {
    setAskedView(next);
    window.history.replaceState(null, '', next === 'traze' ? '/zamena?prikaz=traze' : '/zamena');
  }

  const payList = payLimit != null && myCar ? results.pay.filter((c) => c.price - myCar.price <= payLimit) : results.pay;
  // Tab counts are what the tab will actually show, the pay cap included.
  const shownIn: Record<Group, Car[]> = { similar: results.similar, receive: results.receive, pay: payList };
  const list = realFirst(shownIn[group]);

  return (
    <div className="flex flex-col pb-28">
      <header className="app-page-header safe-top !static">
        <div className="app-container py-5">
          <h1 className="app-page-title text-app-primary">{view === 'traze' ? 'Ko traži moj auto?' : 'Šta mogu da dobijem za svoj auto?'}</h1>
          <p className="mt-1 max-w-[60ch] text-sm text-app-secondary">{view === 'traze' ? 'Vlasnici koji su napisali da žele baš ovakav auto, i kolika je doplata između vas.' : 'Unesi svoj auto i odmah vidi sve automobile koje možeš da dobiješ u zamenu, i kolika je doplata. Bez registracije.'}</p>
        </div>
      </header>

      <div className="app-container pt-5">
        {!guestReady || !garageReady ? (
          <div className="h-56 animate-pulse rounded-2xl border border-surface bg-card-surface" />
        ) : showForm ? (
          <form onSubmit={submit} className="rounded-2xl border border-surface bg-card-surface p-4 sm:p-6" noValidate>
            <h2 className="text-base font-bold text-app-primary">Tvoj auto</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-app-primary">
                Marka
                <span className="relative">
                  <select value={brand} onChange={(e) => { setBrand(e.target.value); setModel(''); }} className="control-focus min-h-[48px] w-full appearance-none rounded-xl border border-surface bg-elevated pl-3 pr-9 text-[16px] font-normal text-app-primary">
                  <option value="">Izaberi marku</option>
                  {BRAND_NAMES.map((b) => <option key={b} value={b}>{brandLabel(b)}</option>)}
                </select>
                  <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-app-muted" />
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-app-primary">
                Model
                <span className="relative">
                  <select value={model} onChange={(e) => setModel(e.target.value)} disabled={!brand} className="control-focus min-h-[48px] w-full appearance-none rounded-xl border border-surface bg-elevated pl-3 pr-9 text-[16px] font-normal text-app-primary disabled:opacity-50">
                  <option value="">{brand ? 'Izaberi model' : 'Prvo izaberi marku'}</option>
                  {models.map((m) => <option key={m} value={m}>{modelLabel(m)}</option>)}
                </select>
                  <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-app-muted" />
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-app-primary">
                <span>Godište <span className="font-normal text-app-muted">(opciono)</span></span>
                <span className="relative">
                  <select value={year} onChange={(e) => setYear(e.target.value)} className="control-focus min-h-[48px] w-full appearance-none rounded-xl border border-surface bg-elevated pl-3 pr-9 text-[16px] font-normal text-app-primary">
                  <option value="">Izaberi</option>
                  {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
                  <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-app-muted" />
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-app-primary">
                Koliko vredi, otprilike
                <span className="relative">
                  <input
                    inputMode="numeric"
                    value={price}
                    onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="npr. 7500"
                    aria-describedby="price-hint"
                    className="control-focus min-h-[48px] w-full rounded-xl border border-surface bg-elevated pl-3 pr-9 text-[16px] font-normal text-app-primary placeholder:text-app-muted"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-app-muted" aria-hidden="true">€</span>
                </span>
              </label>
            </div>

            {!unknownValue && <div className="mt-2 flex justify-end lg:justify-start">
              <button type="button" onClick={() => { setUnknownValue(true); if (hint) setPrice(String(hint.mid)); }} className="control-focus min-h-[40px] rounded-lg px-1 text-[14px] font-semibold text-brand-text underline-offset-2 hover:underline">Ne znam koliko vredi</button>
            </div>}
            {unknownValue && (
              <div className="mt-2 rounded-xl border border-surface bg-elevated px-4 py-3 text-[14px] leading-5 text-app-secondary" role="status">
                {hint
                  ? <>Uzeli smo srednju cenu {hint.count} sličnih oglasa na sajtu: <strong className="text-app-primary">{formatEuro(hint.mid)}</strong> (raspon {formatEuro(hint.min)} – {formatEuro(hint.max)}). Promeni ako je tvoj u boljem ili lošijem stanju.</>
                  : brandRange
                  ? <>Za ovaj model još nemamo dovoljno oglasa. Drugi {brandLabel(brand)} iz tih godina su na sajtu od {formatEuro(brandRange.min)} do {formatEuro(brandRange.max)}. Upiši otprilike koliko misliš da vredi tvoj, vrednost kasnije lako promeniš. Za precizniju cenu pogledaj isti model na <a href="https://www.polovniautomobili.com" target="_blank" rel="noreferrer" className="font-semibold text-brand-text underline">Polovnim automobilima</a>.</>
                  : <>Za ovaj model još nemamo dovoljno oglasa za procenu. Pogledaj cene istog modela i godišta na <a href="https://www.polovniautomobili.com" target="_blank" rel="noreferrer" className="font-semibold text-brand-text underline">Polovnim automobilima</a> i upiši otprilike. Vrednost kasnije lako promeniš.</>}
              </div>
            )}
            {!unknownValue && <div id="price-hint" className="mt-3 min-h-[20px] text-[14px] text-app-secondary">
              {hint && overpriced(typedValue, hint) ? (
                <span className="text-tone-warn">
                  Slični oglasi su {formatEuro(hint.min)} – {formatEuro(hint.max)}. Sa realnom vrednošću dobićeš više odgovora.{' '}
                  <button type="button" onClick={() => setPrice(String(hint.mid))} className="control-focus rounded font-semibold text-brand-text underline underline-offset-2">Uzmi {formatEuro(hint.mid)}</button>
                </span>
              ) : hint ? (
                <>
                  Slični oglasi na sajtu: {formatEuro(hint.min)} – {formatEuro(hint.max)}.{' '}
                  <button type="button" onClick={() => setPrice(String(hint.mid))} className="control-focus rounded font-semibold text-brand-text underline underline-offset-2">Uzmi {formatEuro(hint.mid)}</button>
                </>
              ) : (
                'Vrednost je samo za poređenje i ne objavljuje se. Kasnije je lako promeniš.'
              )}
            </div>}

            {error && <p role="alert" className="mt-2 text-[14px] font-semibold text-tone-negative">{error}</p>}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="submit" className="btn-primary text-[16px] inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-6 sm:w-auto">
                <Search size={18} aria-hidden="true" />Pokaži zamene
              </button>
              {editing && myCar && <button type="button" onClick={() => { setEditing(false); setBrand(''); setUnknownValue(false); setError(null); }} className="control-focus min-h-[48px] rounded-xl px-4 text-sm font-semibold text-app-secondary hover:bg-hover-surface">Nazad na {brandLabel(myCar.brand)} {modelLabel(myCar.model)}</button>}
            </div>
          </form>
        ) : myCar && (
          <>
            {/* The car being compared, with one way to change it. */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-surface bg-card-surface px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-app-muted">Tvoj auto</p>
                <p className="text-[16px] font-bold text-app-primary">
                  {brandLabel(myCar.brand)} {modelLabel(myCar.model)}{myCar.year ? `, ${myCar.year}` : ''} · {formatEuro(myCar.price)}
                </p>
              </div>
              <button type="button" onClick={() => setEditing(true)} className="control-focus inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-surface px-3.5 text-sm font-semibold text-app-primary hover:bg-hover-surface">
                <Pencil size={15} aria-hidden="true" />Izmeni
              </button>
            </div>

            {overpriced(myCar.price, savedHint) && savedHint && (
              <p className="mt-3 rounded-xl border border-surface bg-card-surface px-4 py-3 text-[14px] leading-5 text-app-secondary">
                <strong className="font-semibold text-tone-warn">Vrednost je iznad sličnih oglasa</strong> ({formatEuro(savedHint.min)} – {formatEuro(savedHint.max)}). Doplate ispod su računate od {formatEuro(myCar.price)}, pa će u dogovoru verovatno biti veće.{' '}
                <button type="button" onClick={() => { guestCarStore.set({ ...myCar, price: savedHint.mid }); setWhatIf(Boolean(garage)); setWhatIfState(Boolean(garage)); setShown(PAGE); }} className="control-focus rounded font-semibold text-brand-text underline underline-offset-2">Računaj sa {formatEuro(savedHint.mid)}</button>
              </p>
            )}

            {seekersAvailable && (
              <div role="group" aria-label="Šta želiš da vidiš" className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-surface bg-elevated p-1">
                {([['dobijam', 'Šta mogu da dobijem', null], ['traze', 'Ko traži moj auto', carsReady ? seekers.length : null]] as const).map(([key, label, count]) => (
                  <button key={key} type="button" aria-pressed={view === key} onClick={() => show(key)}
                    className={`control-focus flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg px-2 text-center text-[14px] font-semibold leading-tight transition-colors sm:text-sm ${view === key ? 'bg-control text-control-foreground' : 'text-app-secondary hover:text-app-primary'}`}>
                    {label}{count ? <span className={`rounded-full px-1.5 text-[12px] font-bold tabular-nums ${view === key ? 'bg-control-foreground/15' : 'bg-control text-control-foreground'}`}>{count}</span> : null}
                  </button>
                ))}
              </div>
            )}

            {view === 'traze' ? (
              <Seekers seekers={seekers} similar={results.similar} ready={carsReady} myCar={myCar} body={myBody} onBody={usingTyped ? setBodyChoice : undefined} onShowAll={() => show('dobijam')} />
            ) : <>
            {/* Three answers to "what can I get": same money, cash back, or I add cash. */}
            <div role="group" aria-label="Vrsta zamene" className="mt-4 grid grid-cols-3 gap-2">
              {GROUPS.map(({ key, label, icon: Icon, on, tone }) => {
                const active = group === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => { setGroup(key); setShown(PAGE); }}
                    className={`control-focus flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2.5 text-center text-app-primary transition-colors ${active ? on : 'border-surface bg-card-surface hover:bg-hover-surface'}`}
                  >
                    <span className="flex items-center gap-1.5 text-[14px] font-bold leading-tight sm:text-sm">
                      <Icon size={15} aria-hidden="true" className={`hidden min-[400px]:block ${tone}`} />{label}
                    </span>
                    <span className={`text-xs font-semibold ${active ? 'text-app-secondary' : 'text-app-muted'}`}>{carsReady ? shownIn[key].length : '…'} {carsReady ? listingsWord(shownIn[key].length) : 'oglasa'}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="text-[14px] text-app-secondary">{GROUPS.find((g) => g.key === group)?.hint}{group === 'similar' ? ` (razlika do ${formatEuro(similarBand(myCar.price))}).` : '.'}</p>
              {/* One optional question, kept to a single control: what kind of car they are after. */}
              <label className="flex items-center gap-2 text-[14px] font-semibold text-app-primary">
                Karoserija
                <span className="relative">
                  <select value={wanted ?? ''} onChange={(e) => { setWanted((e.target.value || null) as BodyType | null); setShown(PAGE); }}
                    className="control-focus min-h-[40px] appearance-none rounded border border-surface bg-elevated pl-3.5 pr-8 text-[14px] font-semibold text-app-primary">
                    <option value="">Bilo koja</option>
                    {WANTED.map((body) => <option key={body} value={body}>{body === 'MPV' ? 'Monovolumen' : BODY_LABELS[body]}</option>)}
                  </select>
                  <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
                </span>
              </label>
            </div>

            {group === 'pay' && (
              <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Koliko najviše možeš da doplatiš">
                <span className="mr-1 text-[14px] font-semibold text-app-primary">Mogu da doplatim:</span>
                {PAY_LIMITS.map((limit) => {
                  const on = payLimit === limit;
                  return (
                    <button key={String(limit)} type="button" aria-pressed={on} onClick={() => { setPayLimit(limit); setShown(PAGE); }}
                      className={`control-focus min-h-[40px] rounded-lg border px-3.5 text-[14px] font-semibold transition-colors ${on ? 'border-control bg-control text-control-foreground' : 'border-surface bg-elevated text-app-secondary hover:bg-hover-surface'}`}>
                      {limit == null ? 'Bilo koliko' : `do ${formatEuro(limit)}`}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-5">
              {!carsReady ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((i) => <div key={i} className="h-72 animate-pulse rounded-2xl border border-surface bg-card-surface" />)}
                </div>
              ) : list.length === 0 ? (
                <div className="rounded-2xl border border-surface bg-card-surface px-5 py-8 text-center">
                  <p className="font-semibold text-app-primary">Za sada nema oglasa u ovoj grupi{wanted ? ` za ${wanted === 'MPV' ? 'monovolumen' : BODY_LABELS[wanted].toLocaleLowerCase('sr')}` : ''}.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {wanted && <button type="button" onClick={() => setWanted(null)} className="control-focus min-h-[44px] rounded-xl border border-surface px-4 text-sm font-semibold text-app-primary hover:bg-hover-surface">Bilo koja karoserija</button>}
                    {GROUPS.filter((g) => g.key !== group && shownIn[g.key].length > 0).map((g) => (
                      <button key={g.key} type="button" onClick={() => { setGroup(g.key); setShown(PAGE); }} className="control-focus min-h-[44px] rounded-xl border border-surface px-4 text-sm font-semibold text-app-primary hover:bg-hover-surface">{g.label} ({shownIn[g.key].length})</button>
                    ))}
                    {!selectedCar && <Link href="/garage" className="btn-primary text-[14px] inline-flex min-h-[44px] items-center px-4">Dodaj svoj auto</Link>}
                  </div>
                </div>
              ) : (
                <>
                  <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                    {list.slice(0, shown).map((car) => (
                      <li key={car.id} onClickCapture={rememberOrigin}><MarketplaceV13Card car={car} trade={getTradeLabel(myCar, car)} /></li>
                    ))}
                  </ul>
                  {list.length > shown && (
                    <div className="mt-6 flex justify-center">
                      <button type="button" onClick={() => setShown((n) => n + PAGE)} className="control-focus min-h-[48px] rounded-xl border border-surface bg-card-surface px-6 text-sm font-semibold text-app-primary hover:bg-hover-surface">
                        Prikaži još ({list.length - shown})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            </>}

            {/* The next step once they have seen what is possible. */}
            {!selectedCar && (
              <div className="mt-8 rounded-2xl bg-brand-dark px-5 py-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:px-7">
                <div>
                  <h2 className="text-lg font-bold text-brand-dark-primary">Neka i drugi nađu tebe</h2>
                  <p className="mt-1 text-sm text-brand-dark-secondary">Dodaj svoj auto besplatno i vlasnici ovih automobila mogu da ti pošalju ponudu.</p>
                </div>
                <Link href="/garage" className="btn-primary text-[16px] mt-4 inline-flex min-h-[48px] shrink-0 items-center px-6 sm:mt-0">Dodaj svoj auto</Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Back from a listing returns here, not to the feed. */
function rememberOrigin() {
  try { sessionStorage.setItem('autotrampa_back', '/zamena'); } catch { /* private mode */ }
}

function Seekers({ seekers, similar, ready, myCar, body, onBody, onShowAll }: {
  seekers: Seeker[];
  similar: Car[];
  ready: boolean;
  myCar: GuestCar;
  body: BodyType | null;
  /** Only for a typed car; a garage car already says what it is. */
  onBody?: (body: BodyType) => void;
  onShowAll: () => void;
}) {
  const name = `${brandLabel(myCar.brand)} ${modelLabel(myCar.model)}`;
  if (!ready) return <div className="mt-5 h-72 animate-pulse rounded-2xl border border-surface bg-card-surface" />;
  // Nobody named it yet: owners of cars worth about the same are the best people to ask.
  const nearby = realFirst(similar).slice(0, 6);

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p role="status" className="text-[14px] text-app-secondary">
          {seekers.length ? <><strong className="text-app-primary">{seekers.length} {ownersWord(seekers.length)}</strong> auto kao tvoj.</> : 'Računamo model, karoseriju i ko kome doplaćuje.'}
        </p>
        {onBody && (
          <label className="flex items-center gap-2 text-[14px] font-semibold text-app-primary">
            Tvoj auto je
            <span className="relative">
              <select value={body ?? ''} onChange={(e) => { if (e.target.value) onBody(e.target.value as BodyType); }}
                className="control-focus min-h-[40px] appearance-none rounded border border-surface bg-elevated pl-3.5 pr-8 text-[14px] font-semibold text-app-primary">
                {!body && <option value="">Izaberi</option>}
                {(Object.keys(BODY_LABELS) as BodyType[]).map((type) => <option key={type} value={type}>{BODY_LABELS[type]}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-app-muted" />
            </span>
          </label>
        )}
      </div>

      {seekers.length > 0 ? (
        <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-5">
          {seekers.map(({ car, wants, exact }) => (
            <li key={car.id} onClickCapture={rememberOrigin} className="flex flex-col">
              <p className="mb-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-app-primary">
                <UserRoundSearch size={16} aria-hidden="true" className={`shrink-0 ${exact ? 'text-brand-text' : 'text-app-muted'}`} />
                <span className="truncate">{wants}</span>
              </p>
              <MarketplaceV13Card car={car} trade={getTradeLabel(myCar, car)} />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div className="mt-4 rounded-2xl border border-surface bg-card-surface px-5 py-5">
            <p className="font-semibold text-app-primary">Još niko nije napisao da traži {name}.</p>
            <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-app-secondary">
              Mnogi vlasnici to ne upišu, a pristali bi. {nearby.length ? 'Najbolje šanse imaš kod automobila slične vrednosti, pa im pošalji ponudu prvi.' : 'Pogledaj sve oglase i pošalji ponudu prvi.'}
            </p>
            <button type="button" onClick={onShowAll} className="control-focus mt-3 min-h-[44px] rounded-lg border border-surface px-4 text-sm font-semibold text-app-primary hover:bg-hover-surface">Vidi sve što možeš da dobiješ</button>
          </div>
          {nearby.length > 0 && (
            <>
              <h2 className="mt-6 text-base font-bold text-app-primary">Slična vrednost</h2>
              <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                {nearby.map((car) => <li key={car.id} onClickCapture={rememberOrigin}><MarketplaceV13Card car={car} trade={getTradeLabel(myCar, car)} /></li>)}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
