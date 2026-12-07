'use client';

/** Shared classes, the field error line and the props every form step receives. */
import type { CarForm as CarFormType } from '@/types';
import type { FormStep } from '@/lib/car-form';

export const inputClass =
  'h-11 w-full rounded-xl border border-surface dark:border-surface bg-elevated px-3.5 text-sm text-app-primary dark:text-app-primary outline-none transition-all placeholder:text-app-muted hover:border-brand-500/40 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 lg:h-10';

export const selectClass =
  'h-11 w-full rounded-xl border border-surface dark:border-surface bg-elevated px-3.5 text-sm text-app-primary dark:text-app-primary outline-none transition-all hover:border-brand-500/40 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:opacity-50 lg:h-10';

export const errorRing = 'border-tone-negative focus:border-tone-negative focus:ring-ring/15';

export const labelClass =
  'mb-2 block text-xs font-medium text-app-muted lg:mb-1.5';

export interface CarFormFieldsProps {
  form: CarFormType;
  setForm: (form: CarFormType) => void;
  images: string[];
  setImages: (images: string[]) => void;
  errors: Partial<Record<keyof CarFormType, string>>;
  step: FormStep;
}

export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-tone-negative">
      {message}
    </p>
  );
}

