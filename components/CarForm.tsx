'use client';

import { guestCarStore } from '@/lib/guest-car';
import { usePersistentStore } from '@/lib/persistent-store';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { CarForm as CarFormType, MyGarageCar } from '@/types';
import { getCarImages } from '@/types';
import { CarFormFields } from '@/components/car-form/CarFormFields';
import { EMPTY_FORM, LEGACY_DEFAULT_IMAGE, carToForm, validateCarFormStep, validateCarForm, formToMyGarageCar } from '@/lib/car-form';
import type { FormStep } from '@/lib/car-form';


interface AddCarFormProps {
  /** Resolves once saved or refused; the form stays locked until then. */
  onSave: (car: MyGarageCar) => void | Promise<void>;
  onCancel: () => void;
  editingCar?: MyGarageCar | null;
}

export default function CarFormComponent({
  onSave,
  onCancel,
  editingCar,
}: AddCarFormProps) {
  const [form, setForm] =
    useState<CarFormType>(EMPTY_FORM);

  const [images, setImages] =
    useState<string[]>([]);

  const [photoError, setPhotoError] = useState('');

  const [mounted, setMounted] =
    useState(false);

  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const touched = useRef(false);

  const [step, setStep] = useState<FormStep>(1);
  const [validatedStep, setValidatedStep] = useState<FormStep | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard starts inside the form, and the page behind it stays put.
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mounted) return;
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [mounted]);

  // What was typed on the landing page or /zamena is not asked for twice.
  const [, guestReady] = usePersistentStore(guestCarStore);

  useEffect(() => {
    setStep(1);
    setValidatedStep(null);
    if (editingCar) {
      setForm(carToForm(editingCar));
      // Keep every photo on the car, not just the cover.
      const existing = getCarImages(editingCar).filter(
        (img) => img && img !== LEGACY_DEFAULT_IMAGE,
      );
      setImages(existing);
    } else {
      const typed = guestCarStore.get();
      setForm(typed ? {
        ...EMPTY_FORM,
        brand: typed.brand,
        model: typed.model,
        year: typed.year ? String(typed.year) : '',
        price: String(typed.price),
      } : EMPTY_FORM);
      setImages([]);
    }
    setPhotoError('');
  }, [editingCar, guestReady]);

  const visibleErrors = validatedStep === step
    ? validateCarFormStep(form, step)
    : {};

  useEffect(() => {
    if (focusRequest === 0) return;
    const frame = requestAnimationFrame(() => {
      const firstInvalid = contentRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      firstInvalid?.focus();
      firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusRequest]);

  function scrollToTop() {
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function continueStep() {
    const stepErrors = validateCarFormStep(form, step);
    setValidatedStep(step);
    if (Object.keys(stepErrors).length > 0) {
      setFocusRequest((current) => current + 1);
      return;
    }
    setValidatedStep(null);
    setStep((current) => Math.min(current + 1, 3) as FormStep);
    scrollToTop();
  }

  function previousStep() {
    setValidatedStep(null);
    setStep((current) => Math.max(current - 1, 1) as FormStep);
    scrollToTop();
  }

  /** Typed data and photos are not thrown away by one stray tap. */
  function requestClose() {
    if (savingRef.current) return;
    if (touched.current) setConfirmClose(true);
    else onCancel();
  }

  async function handleSave() {
    if (savingRef.current) return;
    const errors = validateCarForm(form);
    if (Object.keys(errors).length > 0) {
      const targetStep: FormStep = errors.brand || errors.model || errors.year || errors.bodyType || errors.fuelType || errors.transmission
        ? 1
        : 2;
      setStep(targetStep);
      setValidatedStep(targetStep);
      setFocusRequest((current) => current + 1);
      return;
    }

    if (images.length === 0) {
      setPhotoError('Dodaj bar jednu stvarnu fotografiju svog vozila pre objave.');
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setPhotoError('');

    const id =
      editingCar?.id ||
      `garage-${Date.now()}`;

    const car = formToMyGarageCar(form, id, images, editingCar);
    // Photos take a while to upload; a second tap must not publish a second listing.
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave(car);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-form-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) requestClose();
      }}
      className="fixed inset-0 z-[95] flex h-[100dvh] w-screen items-center justify-center overflow-hidden app-scrim motion-scrim p-0 outline-none sm:p-4"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
      }}
    >
      <div className="motion-sheet flex h-full w-full flex-col overflow-hidden bg-app dark:bg-app sm:h-[94dvh] sm:max-h-[800px] sm:max-w-[960px] sm:rounded-2xl sm:border sm:border-surface sm:shadow-2xl dark:sm:border-surface">
        <header className="safe-top shrink-0 border-b border-surface bg-app dark:border-surface dark:bg-app">
          <div className="mx-auto w-full max-w-[880px] px-4 pb-3 pt-3 sm:px-6 sm:pt-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 id="car-form-title" className="truncate text-base font-bold text-app-primary dark:text-app-primary sm:text-lg">
                  {editingCar ? 'Izmeni automobil' : 'Dodaj svoj auto'}
                </h1>
                <p className="mt-0.5 text-xs text-app-muted">Korak {step} od 3</p>
              </div>
              <button
                type="button"
                onClick={requestClose}
                aria-label="Zatvori"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-surface bg-elevated text-app-secondary transition hover:border-brand-500/40 hover:bg-hover-surface hover:text-app-primary dark:border-surface"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <ol aria-label="Napredak forme" className="mt-3 grid grid-cols-3 gap-2">
              {([
                [1, 'Vozilo'],
                [2, 'Oglas'],
                [3, 'Fotografije'],
              ] as const).map(([stepNumber, label]) => {
                const active = step === stepNumber;
                const complete = step > stepNumber;
                return (
                  <li key={stepNumber} aria-current={active ? 'step' : undefined} className="min-w-0">
                    <div className={`h-1 rounded-full ${active || complete ? 'bg-brand-500' : 'bg-hover-surface dark:bg-elevated'}`} />
                    <div className={`mt-1.5 flex items-center gap-1.5 truncate text-[11px] font-semibold sm:text-xs ${active ? 'text-app-primary dark:text-app-primary' : 'text-app-muted'}`}>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${active || complete ? 'bg-brand-500 text-on-accent' : 'bg-hover-surface text-app-muted dark:bg-elevated'}`}>
                        {complete ? <Check size={12} strokeWidth={3} /> : stepNumber}
                      </span>
                      <span className="truncate">{label}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </header>

        <main ref={contentRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-[880px] px-4 py-3 sm:px-6 sm:py-4 lg:py-3">
            <div className="mb-3 lg:mb-2">
              <h2 className="text-lg font-bold tracking-tight text-app-primary dark:text-app-primary sm:text-xl">
                {step === 1 ? 'Podaci o vozilu' : step === 2 ? 'Detalji oglasa' : 'Fotografije i oprema'}
              </h2>
              <p className="mt-1 text-sm text-app-muted">
                {step === 1
                  ? 'Izaberi vozilo i unesi osnovne podatke.'
                  : step === 2
                    ? 'Dodaj cenu, grad i opis oglasa.'
                    : 'Dodaj fotografije i označi opremu vozila.'}
              </p>
            </div>

            <div className="rounded-2xl border border-surface bg-card-surface p-3.5 dark:border-surface dark:bg-card-surface sm:p-4">
              <CarFormFields
                key={editingCar?.id ?? 'new-car-form'}
                form={form}
                setForm={(next) => { touched.current = true; setForm(next); }}
                images={images}
                setImages={(nextImages) => {
                  touched.current = true;
                  setImages(nextImages);
                  if (nextImages.length > 0) setPhotoError('');
                }}
                errors={visibleErrors}
                step={step}
              />
              {step === 3 && photoError && <p role="alert" className="mt-3 text-xs font-semibold text-tone-negative">{photoError}</p>}
            </div>
          </div>
        </main>

        <footer className="safe-bottom shrink-0 border-t border-surface bg-app dark:border-surface dark:bg-app">
          <div className="mx-auto flex w-full max-w-[880px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
            {confirmClose ? (
              <div role="alertdialog" aria-labelledby="discard-title" className="w-full sm:flex sm:items-center sm:gap-4">
                <p id="discard-title" className="mb-2.5 text-sm font-semibold text-app-primary sm:mb-0 sm:flex-1">
                  {editingCar ? 'Zatvoriti bez čuvanja izmena?' : 'Zatvoriti? Ono što si uneo neće biti sačuvano.'}
                </p>
                <div className="flex gap-3">
                  <button type="button" onClick={onCancel} className="h-11 flex-1 rounded-xl border border-surface bg-elevated px-4 text-sm font-semibold text-tone-negative transition hover:bg-hover-surface sm:flex-none">
                    Zatvori
                  </button>
                  <button type="button" autoFocus onClick={() => setConfirmClose(false)} className="btn-primary h-11 flex-1 text-sm sm:flex-none sm:px-5">
                    Nastavi unos
                  </button>
                </div>
              </div>
            ) : step === 1 ? (
              <>
                <button
                  type="button"
                  onClick={requestClose}
                  className="h-11 flex-1 rounded-xl border border-surface bg-elevated px-4 text-sm font-semibold text-app-secondary transition hover:border-brand-500/40 hover:bg-hover-surface hover:text-app-primary dark:border-surface sm:flex-none sm:min-w-36"
                >
                  Otkaži
                </button>
                <button type="button" onClick={continueStep} className="btn-primary flex h-11 flex-1 items-center justify-center gap-2 text-sm sm:flex-none sm:min-w-40">
                  Nastavi <ChevronRight size={16} aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={previousStep}
                  disabled={saving}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-surface bg-elevated px-4 text-sm font-semibold text-app-secondary transition hover:border-brand-500/40 hover:bg-hover-surface hover:text-app-primary dark:border-surface sm:flex-none sm:min-w-36"
                >
                  <ChevronLeft size={16} aria-hidden="true" /> Nazad
                </button>
                {step === 2 ? (
                  <button type="button" onClick={continueStep} className="btn-primary flex h-11 flex-1 items-center justify-center gap-2 text-sm sm:flex-none sm:min-w-40">
                    Nastavi <ChevronRight size={16} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" onClick={() => void handleSave()} disabled={saving} aria-busy={saving} className="btn-primary flex h-11 flex-1 items-center justify-center gap-2 text-sm sm:flex-none sm:min-w-44">
                    {saving ? (editingCar ? 'Čuvam…' : 'Objavljujem…') : editingCar ? 'Sačuvaj izmene' : 'Objavi oglas'}
                  </button>
                )}
              </>
            )}
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

