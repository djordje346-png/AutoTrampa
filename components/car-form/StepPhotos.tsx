'use client';

import { Check, ChevronDown } from 'lucide-react';
import { EQUIPMENT_CATEGORIES } from '@/lib/equipment';
import { ImageUpload } from '@/components/image-upload';
import type { StepProps } from '@/components/car-form/CarFormFields';

/** Korak 3: fotografije i oprema. */
export function StepPhotos({ form, images, setImages, openEquipmentGroups, toggleEquipment, toggleEquipmentGroup }: StepProps) {
  return (
    <>
          {/* FOTOGRAFIJE */}
          <section className="border-t border-surface pt-4 dark:border-surface lg:pt-3">

            <div className="mb-3 lg:mb-2">
              <h2 className="text-base font-semibold text-app-primary dark:text-app-primary">
                Fotografije
              </h2>

              <p className="mt-1 text-xs text-app-muted">
                Obavezna je najmanje jedna fotografija. Preporuka za dobar oglas: 4–6 fotografija.
              </p>
            </div>

            <div className="rounded-2xl border border-surface dark:border-surface bg-app dark:bg-app p-3 lg:p-3">
              <ImageUpload
                images={images}
                onChange={setImages}
                maxImages={20}
              />
            </div>

          </section>

          {/* OPREMA */}
          <section className="border-t border-surface pt-4 dark:border-surface lg:pt-3">
            <details>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-app-secondary dark:text-app-secondary">
                <span>Oprema vozila <span className="font-normal text-app-muted">(opciono{form.equipment.length ? ` · ${form.equipment.length} izabrano` : ''})</span></span>
                <ChevronDown size={16} className="shrink-0 text-app-muted" />
              </summary>
              <p className="mb-3 mt-1 text-xs text-app-muted">Označi samo opremu koju vozilo zaista poseduje.</p>
            <div className="space-y-2">
              {EQUIPMENT_CATEGORIES.map((category) => {
                const CatIcon = category.icon;
                const isOpen = openEquipmentGroups.has(category.id);
                const selectedCount = category.items.filter((item) => form.equipment.includes(item.id)).length;
                return (
                  <section key={category.id} className="overflow-hidden rounded-xl border border-surface dark:border-surface">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleEquipmentGroup(category.id)}
                      className="flex min-h-[48px] w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-elevated"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand-500/20 bg-brand-500/10 text-brand-text">
                        <CatIcon size={14} />
                      </span>
                      <span className="min-w-0 flex-1 text-xs font-semibold text-app-primary dark:text-app-primary">{category.label}</span>
                      {selectedCount > 0 && <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-[10px] font-semibold text-brand-text">{selectedCount} izabrano</span>}
                      <ChevronDown size={15} className={`shrink-0 text-app-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="flex flex-wrap gap-2 border-t border-surface p-3 dark:border-surface">
                        {category.items.map((item) => {
                          const active = form.equipment.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleEquipment(item.id)}
                              className={`flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                                active
                                  ? 'border-brand-500 bg-brand-500 text-on-accent'
                                  : 'border-surface bg-elevated text-app-secondary hover:border-brand-500/40 hover:bg-hover-surface hover:text-app-primary dark:border-surface'
                              }`}
                            >
                              {active && <Check size={12} strokeWidth={3} />}
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            </details>
          </section>
    </>
  );
}
