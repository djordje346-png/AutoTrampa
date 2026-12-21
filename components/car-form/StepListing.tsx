'use client';

import type { VehicleCondition } from '@/types';
import { CitySelect } from '@/components/CitySelect';
import { inputClass, selectClass, errorRing, labelClass, FieldError } from '@/components/car-form/form-ui';
import type { StepProps } from '@/components/car-form/CarFormFields';
import { mileageHint } from '@/lib/car-form';

/** Korak 2: cena, kilometraža, grad, stanje i opis oglasa. */
export function StepListing({ form, setForm, errors, update, priceHint }: StepProps) {
  return (
    <>
          {/* CENA I LOKACIJA */}
          <section className="border-t border-surface pt-4 dark:border-surface lg:pt-3">

            <div className="mb-3 lg:mb-2">
              <h2 className="text-base font-semibold text-app-primary dark:text-app-primary">
                Cena i lokacija
              </h2>

              <p className="mt-1 text-xs text-app-muted">
                Informacije koje kupac prvo vidi.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 desktop:grid-cols-3 lg:gap-3">

              <div>
                <label htmlFor="car-price" className={labelClass}>
                  Cena vozila (EUR) *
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
                    placeholder="6500"
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.price)}
                    className={`${inputClass} pr-14 ${errors.price ? errorRing : ''}`}
                  />

                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-app-muted">
                    EUR
                  </span>
                </div>
                <FieldError message={errors.price} />
                {!errors.price && priceHint && (
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-tone-warn" aria-live="polite">{priceHint.message}</p>
                )}
                <p className="mt-1 text-[10px] leading-relaxed text-app-muted">Okvirna vrednost oglasa za poređenje i obračun doplate.</p>
              </div>

              <div>
                <label htmlFor="car-mileage" className={labelClass}>
                  Kilometraža {form.mileageUnknown ? '(nepoznata)' : '*'}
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
                  Ne znam tačnu kilometražu
                </label>
                <FieldError message={errors.mileage} />
                {!errors.mileage && mileageHint(form) && <p className="mt-1 text-xs text-tone-warn" role="status">{mileageHint(form)}</p>}
              </div>

              <div>
                <label htmlFor="car-color" className={labelClass}>
                  Boja
                </label>

                <input
                  id="car-color"
                  value={form.color}
                  onChange={(e) =>
                    update('color', e.target.value)
                  }
                  placeholder="Sapphire Black"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="car-city" className={labelClass}>
                  Grad oglasa *
                </label>

                <CitySelect
                  id="car-city"
                  value={form.city}
                  onChange={(city) => update('city', city)}
                  className={`${inputClass} ${errors.city ? errorRing : ''}`}
                  invalid={Boolean(errors.city)}
                  required
                />
                <FieldError message={errors.city} />
              </div>

              <div>
                <label htmlFor="car-condition" className={labelClass}>Stanje vozila <span className="font-normal">(opciono)</span></label>
                <select
                  id="car-condition"
                  value={form.condition}
                  onChange={(event) => update('condition', event.target.value as VehicleCondition | '')}
                  className={selectClass}
                >
                  <option value="">Nije navedeno</option>
                  <option value="good">Bez većih ulaganja</option>
                  <option value="minor_work">Potrebna manja ulaganja</option>
                  <option value="major_work">Potrebna veća ulaganja</option>
                  <option value="not_running">Neispravan / za popravku</option>
                </select>
              </div>

            </div>
          </section>


          {/* OPIS */}
          <section className="border-t border-surface pt-4 dark:border-surface lg:pt-3">

            <div className="mb-3 lg:mb-2">
              <h2 className="text-base font-semibold text-app-primary dark:text-app-primary">
                Opis
              </h2>

              <p className="mt-1 text-xs text-app-muted">
                Opišite servisnu istoriju, poznate nedostatke ili ulaganja. Ako ostavite prazno, prikazaće se sažetak podataka o vozilu.
              </p>
            </div>

            <textarea
              value={form.description}
              onChange={(e) => update('description', e.target.value.slice(0, 600))}
              rows={3}
              placeholder="Npr. redovno održavan; potrebno je ulaganje u gume; posedujem servisne račune..."
              className="w-full resize-y rounded-xl border border-surface dark:border-surface bg-elevated px-3.5 py-3 text-sm leading-relaxed text-app-primary dark:text-app-primary outline-none transition-all placeholder:text-app-muted hover:border-brand-500/40 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10"
            />
            <p className="mt-1.5 text-right text-[11px] text-app-muted">
              {form.description.length}/600
            </p>

          </section>

    </>
  );
}
