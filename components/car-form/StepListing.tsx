'use client';

import { ChevronDown } from 'lucide-react';
import type { VehicleCondition } from '@/types';
import { BodyTypePicker } from '@/components/BodyTypePicker';
import { CitySelect } from '@/components/CitySelect';
import { inputClass, selectClass, errorRing, labelClass, FieldError } from '@/components/car-form/form-ui';
import type { StepProps } from '@/components/car-form/CarFormFields';

/** Korak 2: karoserija, motor, grad, boja, stanje i opis. */
export function StepListing({ form, errors, update, hasEngineDetails }: StepProps) {
  return (
    <>
          {/* KAROSERIJA */}
          <section >

            <div className="mb-2.5">
              <h2 id="car-body-type-label" className="text-base font-semibold text-app-primary dark:text-app-primary">
                Tip karoserije *
              </h2>

              <p className="mt-0.5 text-xs text-app-muted">
                Izaberite tip karoserije vozila.
              </p>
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

          {/* LOKACIJA */}
          <section className="border-t border-surface pt-4 dark:border-surface lg:pt-3">

            <div className="mb-3 lg:mb-2">
              <h2 className="text-base font-semibold text-app-primary dark:text-app-primary">
                Lokacija i izgled
              </h2>

              <p className="mt-1 text-xs text-app-muted">
                Gde se auto nalazi i u kakvom je stanju.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 desktop:grid-cols-3 lg:gap-3">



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
