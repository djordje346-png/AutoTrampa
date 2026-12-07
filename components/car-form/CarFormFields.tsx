'use client';

import { useState } from 'react';
import type { CarForm as CarFormType } from '@/types';
import { getCarModels, isCataloguedModel } from '@/lib/car-catalog';
import { useMarketplace } from '@/hooks/use-marketplace';
import { checkPrice, type PriceHint } from '@/lib/price-check';
import type { CarFormFieldsProps } from '@/components/car-form/form-ui';
import { StepVehicle } from '@/components/car-form/StepVehicle';
import { StepListing } from '@/components/car-form/StepListing';
import { StepPhotos } from '@/components/car-form/StepPhotos';

/** Everything a step needs from the form: values, errors and the update helpers. */
export interface StepProps {
  form: CarFormType;
  setForm: (form: CarFormType) => void;
  images: string[];
  setImages: (images: string[]) => void;
  errors: CarFormFieldsProps['errors'];
  setManualModelSelected: (value: boolean) => void;
  openEquipmentGroups: Set<string>;
  update: <K extends keyof CarFormType>(key: K, value: CarFormType[K]) => void;
  updateBrand: (brand: string) => void;
  toggleEquipment: (id: string) => void;
  toggleEquipmentGroup: (id: string) => void;
  modelOptions: ReturnType<typeof getCarModels>;
  priceHint: PriceHint | null;
  hasEngineDetails: boolean;
  showManualModel: boolean;
}

export function CarFormFields({
  form,
  setForm,
  images,
  setImages,
  errors,
  step,
}: CarFormFieldsProps) {
  const [manualModelSelected, setManualModelSelected] = useState(false);
  // Comparable listings for the price hint. Shares the feed's cached query.
  const { cars: marketplaceCars } = useMarketplace();
  const [openEquipmentGroups, setOpenEquipmentGroups] = useState<Set<string>>(() => new Set(['safety']));

  function update<K extends keyof CarFormType>(
    key: K,
    value: CarFormType[K],
  ) {
    setForm({
      ...form,
      [key]: value,
    });
  }

  function updateBrand(brand: string) {
    setForm({
      ...form,
      brand,
      model: '',
    });
    setManualModelSelected(false);
  }

  function toggleEquipment(id: string) {
    const next = form.equipment.includes(id)
      ? form.equipment.filter((e) => e !== id)
      : [...form.equipment, id];
    update('equipment', next);
  }

  function toggleEquipmentGroup(id: string) {
    setOpenEquipmentGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const modelOptions = getCarModels(form.brand);
  const priceHint = checkPrice(
    { brand: form.brand, model: form.model, year: parseInt(form.year, 10) || null, price: parseInt(form.price, 10) || 0 },
    marketplaceCars,
  );
  const hasEngineDetails = Boolean(form.engine || form.displacement || form.power || form.torque);
  const showManualModel = manualModelSelected || Boolean(
    form.model.trim() && !isCataloguedModel(form.brand, form.model),
  );

  const stepProps: StepProps = { form, setForm, images, setImages, errors, setManualModelSelected, openEquipmentGroups, update, updateBrand, toggleEquipment, toggleEquipmentGroup, modelOptions, priceHint, hasEngineDetails, showManualModel };

  return (
    <div className="space-y-5 lg:space-y-3.5">
      {step === 1 && <StepVehicle {...stepProps} />}
      {step === 2 && <StepListing {...stepProps} />}
      {step === 3 && <StepPhotos {...stepProps} />}
    </div>
  );
}
