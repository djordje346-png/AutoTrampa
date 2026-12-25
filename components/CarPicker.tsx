'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CarFront, Check, ChevronRight, Plus, Warehouse } from 'lucide-react';
import { BottomSheet } from '@/components/BottomSheet';
import { GARAGE_LIMIT, isActiveCar } from '@/hooks/use-garage';
import { displayValue } from '@/lib/car-row';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import { formatEuro, formatYear } from '@/lib/cars';
import type { MyGarageCar } from '@/types';

/** Passed in, not read here: every useGarage() loads the garage again, and the list would open empty. */
export interface CarPickerProps {
  cars: MyGarageCar[];
  selectedId: string;
  selectCar: (id: string) => void;
  onClose: () => void;
  onAddCar: () => void;
}

const TITLE = 'Koji auto menjaš?';
const ACTION = 'control-focus flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2 text-left text-[14px] font-semibold text-app-primary transition-colors hover:bg-elevated';

/** True on phones and tablets, where the list comes up as a sheet. */
export function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const sync = () => setPhone(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return phone;
}

/** The garage cars to choose from, then the two things people come here to do. */
function CarList({ cars, selectedId, selectCar, onClose, onAddCar }: CarPickerProps) {
  const remaining = GARAGE_LIMIT - cars.filter((car) => car.status !== 'traded').length;
  const [broken, setBroken] = useState<Record<string, true>>({});
  const pathname = usePathname();

  return (
    <>
      <div role="group" aria-label={TITLE} className="space-y-1">
        {cars.filter(isActiveCar).map((car) => {
          const active = car.id === selectedId;
          return (
            <button key={car.id} type="button" aria-pressed={active} onClick={() => { selectCar(car.id); onClose(); }}
              className={`control-focus flex min-h-[64px] w-full min-w-0 items-center gap-3 rounded-xl p-2 text-left transition-colors ${active ? 'bg-brand-500/10' : 'hover:bg-elevated'}`}>
              <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-elevated text-app-muted">
                {car.image && !broken[car.id]
                  ? <img src={car.image} alt="" onError={() => setBroken((b) => ({ ...b, [car.id]: true }))} className="h-full w-full object-cover" />
                  : <CarFront size={22} aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold text-app-primary">{brandLabel(car.brand)} {modelLabel(car.model)} {displayValue(car.generation)}</span>
                <span className="mt-0.5 block text-[14px] text-app-secondary">{formatYear(car.year)} · {formatEuro(car.price)}</span>
              </span>
              {active && <Check size={18} className="mr-1 shrink-0 text-brand-text" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <div className="mt-2 border-t border-surface pt-2">
        {remaining > 0 ? (
          <button type="button" onClick={() => { onClose(); onAddCar(); }} className={ACTION}>
            <Plus size={18} className="shrink-0 text-brand-text" aria-hidden="true" />
            <span className="flex-1">Dodaj auto</span>
            <span className="text-[14px] font-medium text-app-muted">još {remaining} {remaining === 1 ? 'mesto' : 'mesta'}</span>
          </button>
        ) : (
          <p className="px-2 py-2.5 text-[14px] text-app-muted">Garaža je popunjena, najviše {GARAGE_LIMIT} automobila.</p>
        )}
        {pathname !== '/garage' && (
          <Link href="/garage" onClick={onClose} className={ACTION}>
            <Warehouse size={18} className="shrink-0 text-app-muted" aria-hidden="true" />
            <span className="flex-1">Uredi u Garaži</span>
            <ChevronRight size={17} className="shrink-0 text-app-muted" aria-hidden="true" />
          </Link>
        )}
      </div>
    </>
  );
}

/** One car picker everywhere: a bottom sheet on a phone, a dropdown under the car on wide screens. */
export function CarPicker({ phone, ...list }: CarPickerProps & { phone: boolean }) {
  if (phone) {
    // Out of the caller's stacking context, so the sheet covers the bottom menu.
    return createPortal(
      <BottomSheet open onClose={list.onClose} title={TITLE} className="!p-4">
        <CarList {...list} />
      </BottomSheet>,
      document.body,
    );
  }
  return (
    <div className="motion-dropdown absolute left-0 top-full z-50 mt-2 max-h-[420px] w-[340px] overflow-y-auto rounded-2xl border border-surface bg-card-surface p-3 shadow-xl">
      <p className="px-2 pb-2 text-[16px] font-bold text-app-primary">{TITLE}</p>
      <CarList {...list} />
    </div>
  );
}
