'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ChevronDown, ChevronRight, X, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { FavoriteModelsEditor } from '@/components/FavoriteModelsEditor';
import { usePreferences, type Preferences } from '@/hooks/use-preferences';
import { BODY_TYPES } from '@/lib/body-types';
import { formatEuro } from '@/lib/cars';
import { useGarage } from '@/hooks/use-garage';
import { brandLabel, modelLabel } from '@/lib/car-brands';

/**
 * One question instead of two: which way the money may go. It maps onto the stored
 * fields (tradePreference, budget, noTopUp, minReceived) that the ranking already reads.
 */
type Money = 'pay' | 'none' | 'receive';
const MONEY: { value: Money; label: string; detail: string }[] = [
  { value: 'pay', label: 'Mogu da doplatim', detail: 'Skuplji auto, razliku dodajem ja' },
  { value: 'none', label: 'Ne doplaćujem', detail: 'Ravna zamena ili jeftiniji auto' },
  { value: 'receive', label: 'Želim da dobijem doplatu', detail: 'Jeftiniji auto i razlika u novcu' },
];
const distances = [50, 100, 200, 300, 550];

function moneyFrom(p: Preferences): Money {
  if (p.tradePreference === 'cheaper') return 'receive';
  if (p.noTopUp) return 'none';
  return 'pay';
}

export function MobilePreferences({ hasGarageCar, autoOpen = false, hideTrigger = false, compactTrigger = false, triggerClassName = '', onDismiss }: { hasGarageCar: boolean; autoOpen?: boolean; hideTrigger?: boolean; compactTrigger?: boolean; triggerClassName?: string; onDismiss?: () => void }) {
  const { preferences, update, mounted } = usePreferences();
  const { selectedCar } = useGarage();
  const autoOpened = useRef(false);
  const amountRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [money, setMoney] = useState<Money>('pay');
  const [amount, setAmount] = useState('');
  const [radius, setRadius] = useState(50);
  const [bodies, setBodies] = useState<string[]>([]);
  const [more, setMore] = useState(false);

  function start() {
    const m = moneyFrom(preferences);
    setMoney(m);
    setAmount(m === 'receive' ? (preferences.minReceived > 0 ? String(preferences.minReceived) : '') : m === 'pay' && preferences.budget ? String(preferences.budget) : '');
    setRadius(preferences.radius);
    setBodies([...preferences.bodyPrefs]);
    setMore(preferences.bodyPrefs.length > 0 || preferences.favoriteModels.length > 0);
    setOpen(true);
  }

  useEffect(() => {
    if (autoOpen && mounted && !autoOpened.current) {
      autoOpened.current = true;
      start();
    }
    // start() reads the latest preferences; running it once on mount is the point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen, mounted]);

  function close() {
    setOpen(false);
    onDismiss?.();
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function pickMoney(next: Money) {
    if (next !== money) setAmount('');
    setMoney(next);
    if (next !== 'none') setTimeout(() => amountRef.current?.focus(), 0);
  }

  async function complete() {
    if (saving) return;
    const value = amount.trim() ? Number(amount) : null;
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100000)) {
      toast.error('Upiši iznos od 0 do 100.000 €.');
      amountRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      const money_patch = money === 'receive'
        ? { tradePreference: 'cheaper' as const, noTopUp: false, budget: null, minReceived: value ?? 0 }
        : money === 'none'
          ? { tradePreference: 'all' as const, noTopUp: true, budget: 0, minReceived: 0 }
          : { tradePreference: 'all' as const, noTopUp: false, budget: value, minReceived: 0 };
      const result = await update({ ...money_patch, radius, bodyPrefs: bodies });
      if (!result.ok) { toast.error(result.message || 'Uslovi nisu sačuvani. Pokušaj ponovo.'); return; }
      toast.success('Uslovi zamene su sačuvani.');
      close();
    } finally { setSaving(false); }
  }

  const carName = hasGarageCar && selectedCar ? `${brandLabel(selectedCar.brand)} ${modelLabel(selectedCar.model)}` : null;
  const chip = (on: boolean) => `control-focus min-h-[44px] rounded-lg border px-4 text-sm font-semibold transition-colors ${on ? 'border-control bg-control text-control-foreground' : 'border-surface bg-elevated text-app-secondary hover:text-app-primary'}`;

  return (
    <>
      {!hideTrigger && (compactTrigger ? (
        <button type="button" onClick={start} disabled={!mounted || !hasGarageCar}
          aria-label="Uredi uslove zamene za izabrani auto"
          className={`control-focus inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-text transition-colors hover:bg-brand-500/10 disabled:opacity-50 ${triggerClassName}`}>
          <Settings2 size={14} aria-hidden="true" /> Uslovi zamene
        </button>
      ) : (
      <button type="button" onClick={start} className="flex w-full items-center gap-3 rounded-2xl border border-brand-500/40 bg-brand-500/[.055] px-3.5 py-3.5 text-left shadow-[0_3px_12px_rgba(245,138,56,.06)] dark:bg-brand-500/[.07]">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-text"><ArrowLeftRight size={20}/></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-app-primary dark:text-app-primary">Uslovi zamene</span>
          <span className="mt-0.5 block truncate text-[11px] text-app-secondary dark:text-app-secondary">
            {mounted ? `${preferences.noTopUp ? 'Bez doplate' : preferences.budget ? `Do ${formatEuro(preferences.budget)}` : 'Budžet nije zadat'} · ${preferences.radius >= 550 ? '500+ km' : `${preferences.radius} km`}${preferences.favoriteModels.length ? ` · ${preferences.favoriteModels.length} omiljenih modela` : ''}` : 'Podesi uslove za svoj auto'}
          </span>
        </span>
        <span className="flex items-center gap-1 text-xs font-semibold text-brand-text">Uredi <ChevronRight size={15}/></span>
      </button>
      ))}

      {open && <div className="fixed inset-0 z-[110] flex items-end justify-center app-scrim motion-scrim p-0 sm:items-center sm:p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="swap-terms-title" className="motion-sheet flex w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-surface bg-card-surface shadow-2xl sm:rounded-2xl" style={{ maxHeight: 'min(92dvh,800px)' }}>
          <div className="flex items-start justify-between gap-3 border-b border-surface px-5 py-4">
            <div className="min-w-0">
              <h2 id="swap-terms-title" className="text-lg font-extrabold leading-tight text-app-primary">Uslovi zamene</h2>
              {carName && <p className="mt-0.5 truncate text-[13px] text-app-muted">Šta prihvataš za svoj {carName}</p>}
              {carName && <p className="mt-0.5 text-[13px] text-app-muted">Vidi se na tvom oglasu, bez iznosa.</p>}
            </div>
            <button type="button" onClick={close} className="control-focus -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-app-secondary hover:bg-elevated" aria-label="Zatvori"><X size={20} /></button>
          </div>

          <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-5">
            {hasGarageCar && (
              <fieldset>
                <legend className="mb-2.5 text-[15px] font-bold text-app-primary">Doplata</legend>
                <div className="grid gap-2" role="radiogroup">
                  {MONEY.map(option => {
                    const on = money === option.value;
                    return (
                      <div key={option.value} className={`rounded-xl border transition-colors ${on ? 'border-control bg-brand-500/[.07]' : 'border-surface'}`}>
                        <button type="button" role="radio" aria-checked={on} onClick={() => pickMoney(option.value)} className="control-focus flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left">
                          <span>
                            <strong className="block text-[15px] text-app-primary">{option.label}</strong>
                            <span className="mt-0.5 block text-[13px] text-app-muted">{option.detail}</span>
                          </span>
                          <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-control bg-control text-control-foreground' : 'border-[hsl(var(--surface-border))]'}`}>{on && <Check size={12} strokeWidth={3} />}</span>
                        </button>
                        {on && option.value !== 'none' && (
                          <label className="flex items-center gap-3 px-4 pb-4">
                            <span className="w-14 shrink-0 text-[14px] font-semibold text-app-secondary">{option.value === 'pay' ? 'Najviše' : 'Najmanje'}</span>
                            <span className="relative flex-1">
                              <input ref={amountRef} type="text" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value.replace(/[^\d]/g, ''))} placeholder={option.value === 'pay' ? 'bez ograničenja' : 'bilo koliko'}
                                className="h-12 w-full rounded-xl border border-surface bg-elevated pl-3 pr-9 text-base text-app-primary outline-none placeholder:text-app-muted focus:border-brand-500" />
                              <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-app-muted">€</span>
                            </span>
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <fieldset>
              <legend className="mb-2.5 text-[15px] font-bold text-app-primary">Koliko daleko</legend>
              <div className="flex flex-wrap gap-2">
                {distances.map(distance => (
                  <button key={distance} type="button" aria-pressed={radius === distance} onClick={() => setRadius(distance)} className={chip(radius === distance)}>
                    {distance >= 550 ? 'Cela Srbija' : `${distance} km`}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[13px] text-app-muted">Bliži oglasi idu prvi, udaljeniji se i dalje vide.</p>
            </fieldset>

            <div className="border-t border-surface pt-5">
              <button type="button" aria-expanded={more} onClick={() => setMore(v => !v)} className="control-focus flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg text-left">
                <span>
                  <strong className="block text-[15px] text-app-primary">Još želja</strong>
                  <span className="block text-[13px] text-app-muted">Nije obavezno: tip vozila i omiljeni modeli idu prvi</span>
                </span>
                <ChevronDown size={18} aria-hidden="true" className={`shrink-0 text-app-muted transition-transform ${more ? 'rotate-180' : ''}`} />
              </button>
              {more && (
                <div className="mt-4 space-y-6">
                  <fieldset>
                    <legend className="mb-2.5 text-sm font-semibold text-app-secondary">Tip vozila</legend>
                    <div className="flex flex-wrap gap-2">
                      {BODY_TYPES.map(item => {
                        const on = bodies.includes(item.value);
                        return <button key={item.value} type="button" aria-pressed={on} onClick={() => setBodies(prev => on ? prev.filter(x => x !== item.value) : [...prev, item.value])} className={chip(on)}>{item.label}</button>;
                      })}
                    </div>
                  </fieldset>
                  <FavoriteModelsEditor />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-surface px-5 py-4">
            <button type="button" onClick={close} disabled={saving} className="control-focus h-12 rounded-xl px-4 text-sm font-semibold text-app-secondary hover:bg-elevated">Otkaži</button>
            <button type="button" disabled={saving} onClick={() => void complete()} className="control-focus flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-[15px] font-bold text-on-accent hover:bg-[hsl(var(--brand-hover))] disabled:opacity-60">
              {saving ? 'Čuvam…' : <>Sačuvaj<Check size={17} aria-hidden="true" /></>}
            </button>
          </div>
        </section>
      </div>}
    </>
  );
}
