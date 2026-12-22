'use client';

import { CAR_MAKES } from '@/lib/car-catalog';
import { fuelLabel, transmissionLabel } from '@/lib/labels';
import { VehicleCombobox } from '@/components/VehicleCombobox';
import { inputClass, errorRing, labelClass, FieldError } from '@/components/car-form/form-ui';
import type { StepProps } from '@/components/car-form/CarFormFields';
import { FUEL_TYPES, TRANSMISSIONS, mileageHint } from '@/lib/car-form';

function ChipGroup<T extends string>({ label, value, options, render, error, onPick }: { label: string; value: string; options: readonly T[]; render: (option: T) => string; error?: string; onPick: (value: T) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className={labelClass}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button key={option} type="button" aria-pressed={value === option} aria-invalid={Boolean(error)} onClick={() => onPick(option)}
            className={`h-11 flex-1 whitespace-nowrap rounded-lg border px-3 text-sm ${value === option ? 'border-app-primary bg-brand-500 font-bold text-on-accent ring-1 ring-app-primary' : error ? 'border-tone-negative font-semibold' : 'border-surface bg-card-surface font-semibold'}`}>
            {render(option)}
          </button>
        ))}
      </div>
      <FieldError message={error} />
    </fieldset>
  );
}

/** Korak 1: marka, model, godište, kilometraža, gorivo, menjač i vrednost. */
export function StepVehicle({ form, setForm, errors, priceHint, setManualModelSelected, update, updateBrand, modelOptions, showManualModel }: StepProps) {
  return (
    <>
              <section>
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <VehicleCombobox
                      id="car-brand"
                      label="Marka"
                      value={form.brand}
                      options={CAR_MAKES}
                      placeholder="Pretraži marku"
                      invalid={Boolean(errors.brand)}
                      className={inputClass}
                      onChange={updateBrand}
                    />
                    <FieldError message={errors.brand} />
                  </div>
                  <div>
                    {showManualModel ? (
                      <>
                        <label htmlFor="car-model-manual" className={labelClass}>Model *</label>
                        <input
                          id="car-model-manual"
                          value={form.model}
                          onChange={(event) => update('model', event.target.value)}
                          placeholder="Unesi naziv modela"
                          aria-invalid={Boolean(errors.model)}
                          className={`${inputClass} ${errors.model ? errorRing : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setManualModelSelected(false);
                            update('model', '');
                          }}
                          className="mt-1.5 text-left text-[11px] font-medium text-brand-text hover:underline"
                        >
                          Izaberi model iz kataloga
                        </button>
                      </>
                    ) : (
                      <VehicleCombobox
                        id="car-model"
                        label="Model"
                        value={form.model}
                        options={modelOptions}
                        placeholder="Pretraži model"
                        disabled={!form.brand}
                        invalid={Boolean(errors.model)}
                        className={inputClass}
                        onChange={(model) => update('model', model)}
                        onChooseOther={(searchText) => {
                          setManualModelSelected(true);
                          update('model', searchText);
                        }}
                      />
                    )}
                    <FieldError message={errors.model} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="car-year" className={labelClass}>Godište</label>
                    <input
                      id="car-year"
                      required
                      value={form.year}
                      onChange={(event) => update('year', event.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="npr. 2005"
                      inputMode="numeric"
                      aria-invalid={Boolean(errors.year)}
                      className={`${inputClass} ${errors.year ? errorRing : ''}`}
                    />
                    <FieldError message={errors.year} />
                  </div>
              <div>
                <label htmlFor="car-mileage" className={labelClass}>
                  Kilometraža {form.mileageUnknown ? '(nepoznata)' : ''}
                </label>

                <div className="relative">
                  <input
                    id="car-mileage"
                    required={!form.mileageUnknown}
                    value={form.mileage}
                    disabled={form.mileageUnknown}
                    onChange={(e) =>
                      update(
                        'mileage',
                        e.target.value.replace(/\D/g, ''),
                      )
                    }
                    placeholder={form.mileageUnknown ? 'Nije navedena' : 'npr. 198000'}
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.mileage)}
                    className={`${inputClass} pr-14 disabled:cursor-not-allowed disabled:opacity-60 ${errors.mileage ? errorRing : ''}`}
                  />

                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-app-muted">
                    KM
                  </span>
                </div>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-[11px] text-app-muted">
                  <input
                    type="checkbox"
                    checked={form.mileageUnknown}
                    onChange={(event) => setForm({ ...form, mileageUnknown: event.target.checked, mileage: event.target.checked ? '' : form.mileage })}
                    className="h-4 w-4 rounded border-surface accent-brand-500"
                  />
                  Ne znam
                </label>
                <FieldError message={errors.mileage} />
                {!errors.mileage && mileageHint(form) && <p className="mt-1 text-xs text-tone-warn" role="status">{mileageHint(form)}</p>}
              </div>
                  </div>
                  <ChipGroup label="Gorivo" value={form.fuelType} options={FUEL_TYPES} render={fuelLabel} error={errors.fuelType} onPick={(value) => update('fuelType', value)} />
                  <ChipGroup label="Menjač" value={form.transmission} options={TRANSMISSIONS} render={transmissionLabel} error={errors.transmission} onPick={(value) => update('transmission', value)} />
              <div>
                <label htmlFor="car-price" className={labelClass}>
                  Koliko vredi (€)
                </label>

                <div className="relative">
                  <input
                    id="car-price"
                    required
                    value={form.price}
                    onChange={(e) =>
                      update(
                        'price',
                        e.target.value.replace(/\D/g, ''),
                      )
                    }
                    placeholder="npr. 6500"
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.price)}
                    className={`${inputClass} !text-lg font-bold pr-14 ${errors.price ? errorRing : ''}`}
                  />

                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-app-muted">
                    €
                  </span>
                </div>
                <FieldError message={errors.price} />
                {!errors.price && priceHint && (
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-tone-warn" aria-live="polite">{priceHint.message}</p>
                )}
                <p className="mt-1 text-[10px] leading-relaxed text-app-muted">Po ovome se računa doplata.</p>
              </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-1 text-[10px] text-app-muted">
                  <span>Podaci o vozilima:</span>
                  <a href="https://vehiclesdb.com" target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2 hover:text-brand-text">VehiclesDB</a>
                  <span aria-hidden="true">·</span>
                  <a href="/attribution/vehiclesdb-2026.10.3.md" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-brand-text">Licenca i izvori</a>
                </div>
              </section>

    </>
  );
}
