'use client';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { listingsWord } from '@/lib/cars';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, ArrowRight } from 'lucide-react';
import { toast } from '@/lib/toast';
import { getTradeLabel, type TradeTone } from '@/lib/trade';
import { useSaved } from '@/hooks/use-saved';
import { useGarage } from '@/hooks/use-garage';
import { useAuth } from '@/hooks/use-auth';
import { useActiveOfferIds } from '@/hooks/use-offers';
import { useMarketplace } from '@/hooks/use-marketplace';
import { TradeOfferSheet } from '@/components/TradeOfferSheet';
import { SavedRow } from '@/components/SavedRow';
import { Car } from '@/types';
import { brandLabel, modelLabel } from '@/lib/car-brands';

type Filter = 'all' | TradeTone;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Sve' },
  { value: 'they-add', label: 'Doplata tebi' },
  { value: 'even', label: 'Ravna' },
  { value: 'you-add', label: 'Ti doplaćuješ' },
];

export default function SavedClient() {
  const { saved: savedIds, remove: removeSaved, save, clear, mounted } = useSaved();
  const { selectedCar } = useGarage();
  const activeOfferIds = useActiveOfferIds(selectedCar?.id);
  const [filter, setFilter] = useState<Filter>('all');
  const { cars: marketplaceCars } = useMarketplace();
  const { isLoggedIn, mounted: authReady, requireAuth } = useAuth();
  const [confirmClear, setConfirmClear] = useState(false);
  const [offerCar, setOfferCar] = useState<Car | null>(null);
  const router = useRouter();

  const showTrade = authReady && isLoggedIn && selectedCar !== null;

  // Keep the order the user saved them in.
  const savedCars: Car[] = savedIds
    .map(id => marketplaceCars.find(c => c.id === id))
    .filter((c): c is Car => Boolean(c));

  /**
   * Wish list is where the offer is usually sent from, so the card keeps the
   * primary action. Same guards as everywhere else: sign in first, then a car
   * of your own, otherwise say why instead of doing nothing.
   */
  const rows = savedCars.map((car) => ({ car, trade: showTrade ? getTradeLabel(selectedCar!, car) : null }));
  const countOf = (value: Filter) => (value === 'all' ? rows.length : rows.filter((row) => row.trade?.tone === value).length);
  // A filter whose last listing was just removed falls back to the whole list.
  const active: Filter = showTrade && countOf(filter) > 0 ? filter : 'all';
  const visibleRows = active === 'all' ? rows : rows.filter((row) => row.trade?.tone === active);

  function openOffer(car: Car) {
    const continueToOffer = () => setOfferCar(car);
    if (!requireAuth('Prijavi se da pošalješ ponudu za zamenu', continueToOffer)) return;
    if (!selectedCar) {
      toast.error('Prvo dodaj svoj auto u garažu.', {
        description: 'Ponuda je razlika u vrednosti između tvog i ovog auta.',
        action: { label: 'Garaža', onClick: () => router.push('/garage') },
      });
      return;
    }
    continueToOffer();
  }

  function remove(car: Car) {
    removeSaved(car.id);
    toast('Uklonjeno iz sačuvanih', {
      description: `${brandLabel(car.brand)} ${modelLabel(car.model)}`,
      action: { label: 'Vrati', onClick: () => save(car.id) },
    });
  }

  function clearAll() {
    const restore = [...savedIds];
    clear();
    setConfirmClear(false);
    toast('Lista je ispražnjena', {
      description: `Uklonjeno oglasa: ${restore.length}`,
      action: { label: 'Vrati', onClick: () => restore.forEach(save) },
    });
  }

  if (!mounted) {
    return (
      <div className="flex flex-col">
        <header className="app-page-header safe-top">
          <div className="app-container py-4">
            <h1 className="app-page-title text-app-primary">Sačuvano</h1>
          </div>
        </header>
        <div className="app-container space-y-3 pt-6">
          <div className="h-56 animate-pulse rounded-2xl bg-card-surface dark:bg-card-surface" />
          <div className="h-56 animate-pulse rounded-2xl bg-card-surface dark:bg-card-surface" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <header className="app-page-header safe-top">
        <div className="app-container flex items-center justify-between gap-3 py-4">
          <div>
            <h1 className="app-page-title text-app-primary">Sačuvano</h1>
            <p className="mt-0.5 text-xs text-app-muted">
              {savedCars.length === 0
                ? 'Tvoja lista želja'
                : `${savedCars.length} ${listingsWord(savedCars.length)}`}
            </p>
          </div>
        </div>
        {showTrade && savedCars.length > 1 && (
          <div role="group" aria-label="Filter po doplati" className="app-container scrollbar-hide flex gap-1.5 overflow-x-auto pb-3">
            {FILTERS.filter((option) => countOf(option.value) > 0).map((option) => (
              <button key={option.value} type="button" aria-pressed={active === option.value} onClick={() => setFilter(option.value)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-lg border px-2.5 text-[14px] font-semibold ${active === option.value ? 'border-transparent bg-control text-control-foreground' : 'border-surface bg-card-surface text-app-secondary'}`}>
                {option.label} <span className="tabular-nums">{countOf(option.value)}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="app-container mt-3 grid grid-cols-1 gap-2.5 pb-4 md:grid-cols-2 lg:gap-3">
        {savedCars.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-24 text-center">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-elevated">
              <Heart size={32} className="text-app-muted" />
            </div>
            <h2 className="text-base font-bold text-app-primary">Nema sačuvanih oglasa</h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-app-secondary">
              Pritisni <Heart size={13} className="mx-0.5 inline text-secondary-accent" /> ikonu na bilo kom
              oglasu da ga sačuvaš ovde.
            </p>
            <Link
              href="/"
              className="btn-primary text-[14px] mt-6"
            >
              Pogledaj oglase
              <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            {visibleRows.map(({ car, trade }) => (
              <SavedRow key={car.id} car={car} trade={trade} offerId={activeOfferIds.get(car.id)} onOffer={openOffer} onRemove={remove} />
            ))}
            <button type="button" onClick={() => setConfirmClear(true)}
              className="col-span-full mx-auto mt-2 min-h-[44px] rounded-lg px-4 text-[14px] font-semibold text-app-muted hover:text-tone-negative">
              Obriši sve sačuvane
            </button>
          </>
        )}
      </div>

      {confirmClear && (
        <ConfirmDialog title="Obrisati celu listu?" confirmLabel="Obriši sve" onConfirm={clearAll} onCancel={() => setConfirmClear(false)}>
          Iz sačuvanih se uklanja {savedCars.length} {listingsWord(savedCars.length)}.
        </ConfirmDialog>
      )}

      <TradeOfferSheet car={offerCar} myCar={selectedCar} onClose={() => setOfferCar(null)} />
    </div>
  );
}
