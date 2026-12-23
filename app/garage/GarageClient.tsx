'use client';

import { ShareListing } from '@/components/ShareListing';
import { LEGAL } from '@/lib/legal';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Repeat, Settings2, Plus, Pencil as Edit3, Trash2, Check, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { carTitle, formatEuro, formatKm } from '@/lib/cars';
import { transmissionLabel, fuelLabel } from '@/lib/labels';
import { carSubtitle } from '@/lib/car-row';
import { MyGarageCar, getCarImages } from '@/types';
import { garageErrorMessage, useGarage } from '@/hooks/use-garage';
import { useAuth } from '@/hooks/use-auth';
import { useUser } from '@/hooks/use-user';
import { requestPhoneAction } from '@/hooks/use-phone-gate';
import { SignedOutPage } from '@/components/SignedOut';
import CarForm from '@/components/CarForm';
import { MobilePreferences } from '@/components/MobilePreferences';
import { brandLabel, modelLabel } from '@/lib/car-brands';

export default function GarageClient() {
  const router = useRouter();
  const params = useSearchParams();
  const { cars, selectedId, selectCar, addCar, updateCar, removeCar, setCarStatus, canAddCar, limit, mounted, ownerPhone } = useGarage();
  const { isLoggedIn, userId, mounted: authReady } = useAuth();
  const { user: profile, profileReady } = useUser();
  const [showForm, setShowForm] = useState(false);
  const [preferencesCarId, setPreferencesCarId] = useState<string | null>(null);
  const [editingCar, setEditingCar] = useState<MyGarageCar | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MyGarageCar | null>(null);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const handledEdit = useRef<string | null>(null);
  const editId = params.get('edit');

  useEffect(() => {
    if (!editId) {
      handledEdit.current = null;
      return;
    }
    if (!authReady || !isLoggedIn || !mounted || handledEdit.current === editId) return;
    handledEdit.current = editId;
    // Resolve only against the signed-in account's garage, never a public ad.
    const car = cars.find(item => item.id === editId);
    if (car) {
      setEditingCar(car);
      setShowForm(true);
    } else {
      toast.error('Vozilo nije pronađeno u tvojoj garaži.');
    }
    const next = new URLSearchParams(params.toString());
    next.delete('edit');
    router.replace(next.size ? `/garage?${next.toString()}` : '/garage', { scroll: false });
  }, [authReady, cars, editId, isLoggedIn, mounted, params, router]);

  function openAddForm() {
    if (!canAddCar) {
      toast.error(`Dostignut je limit od ${limit} vozila u garaži.`, {
        description: 'Obriši neko vozilo da bi dodao novo.',
      });
      return;
    }
    setEditingCar(null);
    requestPhoneAction(() => setShowForm(true), profileReady && profile.id === userId ? profile.phone : null);
  }

  function openEditForm(car: MyGarageCar) {
    setEditingCar(car);
    setShowForm(true);
  }

  async function handleSave(car: MyGarageCar) {
    const result = editingCar ? await updateCar(car) : await addCar(car);

    if (!result.ok) {
      toast.error(garageErrorMessage(result.error, editingCar ? 'update' : 'add', limit));
      return;
    }

    if (!editingCar) {
      const createdId = result.id ?? car.id;
      selectCar(createdId);
      setPreferencesCarId(createdId);
    }
    toast.success(editingCar ? 'Izmene sačuvane.' : 'Vozilo dodato. Podesi šta želiš u zamenu.');
    setShowForm(false);
    setEditingCar(null);
  }

  async function confirmRemove() {
    if (!pendingDelete) return;
    const result = await removeCar(pendingDelete.id);
    if (!result.ok) {
      toast.error(garageErrorMessage(result.error, 'remove', limit));
    } else {
      toast.success(`${brandLabel(pendingDelete.brand)} ${modelLabel(pendingDelete.model)} obrisan iz garaže.`);
    }
    setPendingDelete(null);
  }

  /** "Zamenjen" takes the car off the marketplace and closes its pending offers. */
  async function toggleTraded(car: MyGarageCar) {
    const next = car.status === 'traded' ? 'active' : 'traded';
    setStatusBusyId(car.id);
    const result = await setCarStatus(car.id, next);
    setStatusBusyId(null);
    if (!result.ok) {
      toast.error(garageErrorMessage(result.error, 'update', limit));
      return;
    }
    toast.success(next === 'traded'
      ? `${brandLabel(car.brand)} ${modelLabel(car.model)} je označen kao zamenjen.`
      : `${brandLabel(car.brand)} ${modelLabel(car.model)} je ponovo aktivan oglas.`, {
      description: next === 'traded'
        ? 'Oglas više nije u ponudi, a otvorene ponude za njega su zatvorene.'
        : 'Oglas se ponovo prikazuje drugim korisnicima.',
    });
  }

  if (authReady && !isLoggedIn) {
    return (
      <SignedOutPage
        heading="Garaža"
        title="Garaža je vezana za nalog"
        description="Prijavi se da dodaš svoja vozila i vidiš koliko je doplata na svakom oglasu."
        reason="Prijavi se da otvoriš svoju garažu"
      />
    );
  }

  if (!mounted || !authReady) {
    return (
      <div className="flex flex-col">
        <header className="app-page-header safe-top">
          <div className="app-container py-4">
            <h1 className="app-page-title text-app-primary">Garaža</h1>
            <p className="text-xs text-app-muted mt-0.5">Tvoja kolekcija vozila</p>
          </div>
        </header>
        {/* Same grid as the loaded state, so nothing jumps when cars arrive. */}
        <div className="app-container grid grid-cols-1 gap-4 pt-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl border border-surface bg-card-surface dark:border-surface dark:bg-card-surface" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <header className="app-page-header safe-top">
        <div className="app-container flex items-center justify-between py-4">
          <div>
            <h1 className="app-page-title text-app-primary">Garaža</h1>
            <p className="text-xs text-app-muted mt-0.5">{cars.length} / {limit} vozila u garaži</p>
          </div>
          <button
            onClick={openAddForm}
            aria-disabled={!canAddCar}
              className={`btn-primary btn-primary-compact flex-shrink-0 text-xs ${
              canAddCar ? 'bg-brand-500 hover:bg-brand-600' : 'bg-brand-500/40'
            }`}
          >
            <Plus size={14} strokeWidth={2.5} className="flex-shrink-0" />
            <span className="whitespace-nowrap">Dodaj auto</span>
          </button>
        </div>
      </header>

      <div className="app-container pt-4 space-y-4 pb-4">
        {/*
          * Listings deliberately do not carry a phone number (it lives in the
          * private `profiles` row), so an account without one is invisible to
          * buyers: their "Pozovi" button is disabled everywhere. Only worth
          * saying once there is a listing to be unreachable about.
        */}
        {cars.length > 0 && !ownerPhone.trim() && (
          <div className="flex flex-col gap-2 rounded-2xl border border-tone-warn-surface bg-tone-warn-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <TriangleAlert size={16} className="mt-0.5 shrink-0 text-tone-warn" />
              <div>
                <p className="text-sm font-bold text-app-primary dark:text-app-primary">Drugi vlasnici ne mogu da te pozovu</p>
                <p className="mt-0.5 text-xs leading-relaxed text-app-secondary dark:text-app-secondary">
                  Broj telefona nije unet, pa na tvojim oglasima stoji onemogućeno dugme „Pozovi“.
                  Dodaj broj u profilu da te dobiju jednim klikom.
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className="btn-primary btn-primary-compact flex-shrink-0 text-xs"
            >
              Dodaj broj
            </Link>
          </div>
        )}

        {cars.length === 0 && (
          <div className="rounded-2xl border border-surface dark:border-surface bg-card-surface dark:bg-card-surface px-5 py-8 text-center">
            <h2 className="text-base font-bold text-app-primary dark:text-app-primary">Garaža je prazna</h2>
            <p className="mt-1 text-sm text-app-muted">Dodaj auto da bi pratio njegovu vrednost i specifikacije.</p>
            <button onClick={openAddForm} className="btn-primary mt-5">Dodaj auto</button>
          </div>
        )}
        {/*
          * Same card as the feed: 16:9 image, title, one spec row, then the
          * figures. Garage-specific controls replace the feed's single link —
          * "Izaberi" only where the car is not already the active one, plus
          * uredi/obriši. Opening the photo or title goes to the same listing
          * page visitors see for every other car.
          */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {cars.map(car => {
          const isSelected = car.id === selectedId;
          const images = getCarImages(car);

          return (
            <article key={car.id} className="listing-card group/card flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-surface bg-card-surface text-app-primary">
              <Link
                href={`/car/${car.id}`}
                aria-label={`Otvori oglas: ${brandLabel(car.brand)} ${modelLabel(car.model)}`}
                className="group relative block aspect-[2/1] sm:aspect-[16/10] w-full flex-shrink-0 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
              >
                <img src={car.image} alt={`${brandLabel(car.brand)} ${modelLabel(car.model)}`} className="absolute inset-0 h-full w-full object-cover" />
                {images.length > 1 && (
                  <span className="absolute left-3 top-3 rounded bg-black/70 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                    {images.length} slika
                  </span>
                )}
                {car.status === 'hidden' && (
                  <span className="absolute bottom-3 left-3 rounded bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                    Sakriven
                  </span>
                )}
                {car.status === 'traded' && (
                  <span className="absolute bottom-3 left-3 rounded bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                    Zamenjen
                  </span>
                )}
                {isSelected && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded bg-brand-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-on-accent">
                    <Check size={11} strokeWidth={3} />
                    Aktivno
                  </span>
                )}
                <span className="sr-only">Pogledaj oglas</span>
              </Link>

              <div className="relative flex min-w-0 flex-1 flex-col p-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h2 className="truncate text-[17px] font-bold leading-snug">
                    <Link href={`/car/${car.id}`} className="rounded-sm hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                      {brandLabel(car.brand)} {modelLabel(car.model)}
                    </Link>
                  </h2>
                  <p className="truncate text-[13px] leading-snug text-app-secondary tabular-nums ![text-wrap:nowrap]">
                    {[car.year || null, formatKm(car.mileage), car.specs.fuelType ? fuelLabel(car.specs.fuelType) : null, car.city || null].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-[22px] font-extrabold leading-tight tabular-nums">{formatEuro(car.price)}</p>
                </div>

                <div className="mt-3 border-t border-surface pt-3 sm:mt-auto">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => openEditForm(car)}
                      aria-label={`Izmeni oglas: ${carTitle(car)}`}
                      className="inline-flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-brand-500/45 bg-brand-500/10 px-2 text-[12px] font-semibold text-brand-text transition-colors hover:bg-brand-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 focus-visible:ring-offset-2 dark:text-brand-500 sm:text-[13px]"
                    >
                      <Edit3 size={14} className="shrink-0" />
                      Izmeni oglas
                    </button>
                    <button
                      onClick={() => setPendingDelete(car)}
                      aria-label={`Obriši ${brandLabel(car.brand)} ${modelLabel(car.model)} iz garaže`}
                      className="inline-flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-tone-negative/30 bg-transparent px-2 text-[12px] font-medium text-tone-negative transition-colors hover:bg-tone-negative-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tone-negative focus-visible:ring-offset-2 sm:text-[13px]"
                    >
                      <Trash2 size={14} className="shrink-0" />
                      Obriši
                    </button>
                  </div>

                  {(car.status ?? 'active') === 'active' && (
                    <ShareListing car={car} className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-surface bg-elevated px-4 text-xs font-semibold text-app-secondary transition-colors hover:bg-hover-surface" />
                  )}

                  <button type="button" onClick={() => { selectCar(car.id); setPreferencesCarId(car.id); }}
                    className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-brand-500/35 bg-brand-500/10 px-4 text-xs font-semibold text-brand-text transition-colors hover:bg-brand-500/15">
                    <Settings2 size={15} /> Uslovi zamene
                  </button>

                  {car.status === 'hidden' ? (
                    <p className="mt-2 rounded-xl border border-surface bg-elevated px-4 py-3 text-xs leading-relaxed text-app-secondary">
                      Oglas je privremeno sakriven jer ga je prijavilo više korisnika. Drugi ga ne vide dok ga ne pregledamo. Za pitanja piši na {LEGAL.email}.
                    </p>
                  ) : (
                  <button
                    type="button"
                    disabled={statusBusyId === car.id}
                    onClick={() => void toggleTraded(car)}
                    className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-surface bg-elevated px-4 text-xs font-semibold text-app-secondary transition-colors hover:bg-hover-surface disabled:opacity-60"
                  >
                    <Repeat size={15} />
                    {car.status === 'traded' ? 'Vrati oglas među aktivne' : 'Označi kao zamenjen'}
                  </button>
                  )}

                  {!isSelected && (
                    <button
                      onClick={() => selectCar(car.id)}
                      className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-brand-500/35 bg-brand-500/10 px-4 text-sm font-semibold text-brand-text transition-colors hover:bg-brand-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/60 focus-visible:ring-offset-2"
                    >
                      <Check size={15} className="shrink-0" />
                      Postavi kao aktivno
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        </div>
      </div>

      {pendingDelete && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-title"
        >
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setPendingDelete(null)} />
          <div className="relative w-full max-w-sm rounded-2xl border border-surface dark:border-surface bg-card-surface dark:bg-card-surface p-6 shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-tone-negative-surface">
              <TriangleAlert size={22} className="text-tone-negative" />
            </div>
            <h3 id="delete-title" className="text-center text-base font-bold text-app-primary dark:text-app-primary">
              Obrisati vozilo?
            </h3>
            <p className="mt-2 text-center text-sm leading-relaxed text-app-secondary dark:text-app-secondary">
              {brandLabel(pendingDelete.brand)} {modelLabel(pendingDelete.model)} {pendingDelete.generation} će biti trajno
              uklonjen iz garaže, zajedno sa fotografijama.
            </p>
            <div className="mt-6 flex gap-2">
              <button
                onClick={() => setPendingDelete(null)}
                className="flex-1 rounded-xl bg-elevated py-3 text-sm font-semibold text-app-primary dark:text-app-primary transition-colors hover:bg-hover-surface"
              >
                Odustani
              </button>
              <button
                onClick={confirmRemove}
                className="flex-1 rounded-xl bg-tone-negative py-3 text-sm font-bold text-on-tone-negative transition-opacity hover:opacity-90"
              >
                Obriši
              </button>
            </div>
          </div>
        </div>
      )}

      {preferencesCarId && selectedId === preferencesCarId && (
        <MobilePreferences key={preferencesCarId} hasGarageCar autoOpen hideTrigger onDismiss={() => setPreferencesCarId(null)} />
      )}

      {showForm && (
        <CarForm
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditingCar(null); }}
          editingCar={editingCar}
        />
      )}
    </div>
  );
}
