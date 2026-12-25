'use client';

import { CarPicker } from '@/components/CarPicker';
import { useCallback, useState } from 'react';
import { CarFront, ChevronDown, Plus } from 'lucide-react';
import type { MyGarageCar } from '@/types';
import { brandLabel, modelLabel } from '@/lib/car-brands';

interface HeaderCarSelectorProps {
  cars: MyGarageCar[];
  selectCar: (id: string) => void;
  selectedCar: MyGarageCar | null;
  ready: boolean;
  onAddCar: () => void;
}

export default function HeaderCarSelector({ cars, selectedCar, ready, selectCar, onAddCar }: HeaderCarSelectorProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [broken, setBroken] = useState<Record<string, true>>({});
  const selectedLabel = selectedCar ? `${brandLabel(selectedCar.brand)} ${modelLabel(selectedCar.model)}` : '';
  if (!ready) return <span className="app-header-car animate-pulse lg:hidden" role="status" aria-label="Učitavanje vozila" />;

  if (!selectedCar) return (
    <button type="button" onClick={onAddCar} className="app-header-car app-header-car-empty lg:hidden">
      <Plus size={17} aria-hidden="true" /><span>Dodaj auto</span>
    </button>
  );

  return (
    <div className="min-w-0 lg:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className="app-header-car" aria-label={`Moj auto: ${selectedLabel}. Izaberi vozilo`}>
        <span className="app-header-car-photo" aria-hidden="true">
          {selectedCar.image && !broken[selectedCar.id] ? <img src={selectedCar.image} alt="" onError={() => setBroken((b) => ({ ...b, [selectedCar.id]: true }))} /> : <CarFront size={20} />}
        </span>
        <span className="min-w-0 text-left"><small>Moj auto</small><strong>{selectedLabel}</strong></span>
        <ChevronDown size={12} className="shrink-0" aria-hidden="true" />
      </button>
      {open && <CarPicker phone cars={cars} selectedId={selectedCar.id} selectCar={selectCar} onClose={close} onAddCar={onAddCar} />}
    </div>
  );
}
