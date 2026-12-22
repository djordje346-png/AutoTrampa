'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft } from 'lucide-react';
import type { CarForm as CarFormType, MyGarageCar } from '@/types';
import { getCarImages } from '@/types';
import { CarFormFields } from '@/components/car-form/CarFormFields';
import { EMPTY_FORM, LEGACY_DEFAULT_IMAGE, carToForm, validateCarFormStep, validateCarForm, formToMyGarageCar } from '@/lib/car-form';
import type { FormStep } from '@/lib/car-form';


interface AddCarFormProps {
  onSave: (car: MyGarageCar) => void;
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

  const [step, setStep] = useState<FormStep>(1);
  const [validatedStep, setValidatedStep] = useState<FormStep | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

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
      setForm(EMPTY_FORM);
      setImages([]);
    }
    setPhotoError('');
  }, [editingCar]);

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

  function handleSave() {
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
    if (editingCar) {
      onSave(car);
      return;
    }
    onSave(car);
  }

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-form-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) onCancel();
      }}
      className="fixed inset-0 z-[2147483647] flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-black/55 p-0 backdrop-blur-[2px] sm:p-4"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 2147483647,
      }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-app dark:bg-app sm:h-[94dvh] sm:max-h-[800px] sm:max-w-[960px] sm:rounded-2xl sm:border sm:border-surface sm:shadow-2xl dark:sm:border-surface">
        <header className="safe-top shrink-0 bg-brand-dark">
          <div className="mx-auto grid min-h-[56px] w-full max-w-[880px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 sm:px-6">
            <button type="button" onClick={onCancel} className="min-h-[44px] justify-self-start text-[15px] font-medium text-brand-dark-primary">Odustani</button>
            <h1 id="car-form-title" className="truncate text-base font-bold text-brand-dark-primary">{editingCar ? 'Izmeni automobil' : 'Dodaj svoj auto'}</h1>
            <p className="justify-self-end text-sm tabular-nums text-brand-dark-secondary">{step} od 3</p>
          </div>
          <div role="progressbar" aria-label="Napredak forme" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} className="h-1.5 w-full bg-hover-surface">
            <div className="h-full bg-brand-500 transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${(step / 3) * 100}%` }} />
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
                  ? 'Izaberite vozilo i unesite njegove osnovne karakteristike.'
                  : step === 2
                    ? 'Dodajte cenu, lokaciju i informacije za vaš oglas.'
                    : 'Dodajte fotografije i označite opremu koju vozilo poseduje.'}
              </p>
            </div>

            <div className="rounded-2xl border border-surface bg-card-surface p-3.5 dark:border-surface dark:bg-card-surface sm:p-4">
              <CarFormFields
                key={editingCar?.id ?? 'new-car-form'}
                form={form}
                setForm={setForm}
                images={images}
                setImages={(nextImages) => {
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
            {step > 1 && (
              <button type="button" onClick={previousStep} className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-surface bg-card-surface px-4 text-sm font-semibold text-app-secondary">
                <ChevronLeft size={16} aria-hidden="true" /> Nazad
              </button>
            )}
            <button type="button" onClick={step < 3 ? continueStep : handleSave} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-dark text-base font-bold text-brand-dark-primary active:scale-[0.98] dark:border dark:border-brand-dark sm:flex-none sm:min-w-56">
              {step === 1 ? 'Dalje: detalji' : step === 2 ? 'Dalje: fotografije' : editingCar ? 'Sačuvaj izmene' : 'Objavi oglas'}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

