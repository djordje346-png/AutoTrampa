'use client';

import { ChevronDown } from 'lucide-react';
import type { FuelType, Transmission } from '@/types';
import { CAR_MAKES } from '@/lib/car-catalog';
import { fuelLabel, transmissionLabel } from '@/lib/labels';
import { BodyTypePicker } from '@/components/BodyTypePicker';
import { VehicleCombobox } from '@/components/VehicleCombobox';
import { inputClass, selectClass, errorRing, labelClass, FieldError } from '@/components/car-form/form-ui';
import type { StepProps } from '@/components/car-form/CarFormFields';
import { FUEL_TYPES, TRANSMISSIONS } from '@/lib/car-form';

/** Korak 1: marka, model, godište, karoserija, gorivo, menjač, motor. */
export function StepVehicle({ form, errors, setManualModelSelected, update, updateBrand, modelOptions, hasEngineDetails, showManualModel }: StepProps) {
  return (
    <>
              <section>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 desktop:grid-cols-3 lg:gap-3">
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
                    <FieldError id="car-brand-error" message={errors.brand} />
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
                          aria-describedby={errors.model ? 'car-model-error' : undefined}
                          className={`${inputClass} ${errors.model ? errorRing : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setManualModelSelected(false);
                            update('model', '');
                          }}
                          className="-mb-1 inline-flex min-h-[44px] items-center text-left text-sm font-semibold text-brand-text hover:underline"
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
                    <FieldError id="car-model-error" message={errors.model} />
                  </div>
                  <div>
                    <label htmlFor="car-year" className={labelClass}>Godište *</label>
                    <input
                      id="car-year"
                      required
                      value={form.year}
                      onChange={(event) => update('year', event.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="npr. 2005"
                      inputMode="numeric"
                      aria-invalid={Boolean(errors.year)}
                      aria-describedby={errors.year ? 'car-year-error' : undefined}
                      className={`${inputClass} ${errors.year ? errorRing : ''}`}
                    />
                    <FieldError id="car-year-error" message={errors.year} />
                  </div>
                  <div>
                    <label htmlFor="car-fuel" className={labelClass}>Gorivo *</label>
                    <div className="relative">
                    <select
                      id="car-fuel"
                      required
                      value={form.fuelType}
                      onChange={(event) => update('fuelType', event.target.value as FuelType | '')}
                      aria-invalid={Boolean(errors.fuelType)}
                      aria-describedby={errors.fuelType ? 'car-fuelType-error' : undefined}
                      className={`${selectClass} appearance-none pr-9 ${errors.fuelType ? errorRing : ''}`}
                    >
                      <option value="">Izaberi gorivo</option>
                      {FUEL_TYPES.map((fuel) => <option key={fuel} value={fuel}>{fuelLabel(fuel)}</option>)}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-app-muted" aria-hidden="true" />
                    </div>
                    <FieldError id="car-fuelType-error" message={errors.fuelType} />
                  </div>
                  <div>
                    <label htmlFor="car-transmission" className={labelClass}>Menjač *</label>
                    <div className="relative">
                    <select
                      id="car-transmission"
                      required
                      value={form.transmission}
                      onChange={(event) => update('transmission', event.target.value as Transmission | '')}
                      aria-invalid={Boolean(errors.transmission)}
                      aria-describedby={errors.transmission ? 'car-transmission-error' : undefined}
                      className={`${selectClass} appearance-none pr-9 ${errors.transmission ? errorRing : ''}`}
                    >
                      <option value="">Izaberi menjač</option>
                      {TRANSMISSIONS.map((transmission) => <option key={transmission} value={transmission}>{transmissionLabel(transmission)}</option>)}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-app-muted" aria-hidden="true" />
                    </div>
                    <FieldError id="car-transmission-error" message={errors.transmission} />
                  </div>
                </div>
              </section>

          {/* KAROSERIJA */}
          <section className="border-t border-surface pt-4 dark:border-surface lg:pt-3">

            <div className="mb-2.5">
              <h2 id="car-body-type-label" className="text-base font-semibold text-app-primary dark:text-app-primary">
                Tip karoserije *
              </h2>
            </div>

            <BodyTypePicker
              value={form.bodyType}
              onChange={(type) => update('bodyType', type)}
              error={errors.bodyType}
            />
            <FieldError id="car-body-type-error" message={errors.bodyType} />
          </section>

          {/* MOTOR */}
          <section className="border-t border-surface pt-4 dark:border-surface lg:pt-3">
            <details>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-app-secondary marker:hidden dark:text-app-secondary">
                <span>Dodatne specifikacije motora <span className="font-normal text-app-muted">(opciono{hasEngineDetails ? ' · podaci uneti' : ''})</span></span>
                <ChevronDown size={16} className="shrink-0 text-app-muted" />
              </summary>
              <p className="mb-3 mt-1 text-xs text-app-muted">Unesi snagu i zapreminu ako ih znaš.</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

              <div>
                <label className={labelClass}>
                  Motor
                </label>

                <input
                  value={form.engine}
                  onChange={(e) =>
                    update('engine', e.target.value)
                  }
                  placeholder="M57D25"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Zapremina
                </label>

                <input
                  value={form.displacement}
                  onChange={(e) =>
                    update(
                      'displacement',
                      e.target.value,
                    )
                  }
                  placeholder="2.5L"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Snaga
                </label>

                <input
                  value={form.power}
                  onChange={(e) =>
                    update('power', e.target.value)
                  }
                  placeholder="177 KS"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Obrtni moment
                </label>

                <input
                  value={form.torque}
                  onChange={(e) =>
                    update('torque', e.target.value)
                  }
                  placeholder="410 Nm"
                  className={inputClass}
                />
              </div>

            </div>
            </details>
          </section>

                <div className="flex flex-wrap items-center gap-x-1 text-[12px] text-app-muted">
                  <span>Podaci o vozilima:</span>
                  <a href="https://vehiclesdb.com" target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2 hover:text-brand-text">VehiclesDB</a>
                  <span aria-hidden="true">·</span>
                  <a href="/attribution/vehiclesdb-2026.10.3.md" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-brand-text">Licenca i izvori</a>
                </div>

    </>
  );
}
