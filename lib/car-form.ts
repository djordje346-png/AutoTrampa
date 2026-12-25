/**
 * Pure CarForm logic: field options, the empty form, conversions between a
 * garage car and the form, the auto-description and validation. No React.
 */
import type { BodyType, CarForm as CarFormType, FuelType, MyGarageCar, Transmission, VehicleCondition } from '@/types';
import { userStore, shortName } from '@/hooks/use-user';
import { getSerbianPlace } from '@/lib/city-coordinates';
import { formatKm } from '@/lib/cars';
import { fuelLabel } from '@/lib/labels';

export const FUEL_TYPES: FuelType[] = [
  'Diesel',
  'Petrol',
  'LPG',
  'CNG',
  'Hybrid',
  'Electric',
];

export const TRANSMISSIONS: Transmission[] = [
  'Manual',
  'Automatic',
  'Semi-Auto',
];

export const EMPTY_FORM: CarFormType = {
  brand: '',
  model: '',
  generation: '',
  year: '',
  bodyType: '',
  color: '',
  mileage: '',
  mileageUnknown: false,
  price: '',
  city: '',
  image: '',
  engine: '',
  displacement: '',
  power: '',
  torque: '',
  fuelType: '',
  transmission: '',
  condition: '',
  equipment: [],
  description: '',
};

export const CURRENT_YEAR = new Date().getFullYear();
export const MIN_YEAR = 1886;
export type FormStep = 1 | 2 | 3;

export const LEGACY_DEFAULT_IMAGE =
  'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';


export function carToForm(car: MyGarageCar): CarFormType {
  return {
    brand: car.brand,
    model: car.model,
    generation: car.generation === '-' ? '' : car.generation,
    year: car.year == null ? '' : String(car.year),
    bodyType: car.bodyType ?? '',
    color: car.color === '-' ? '' : car.color,
    mileage: car.mileage == null ? '' : String(car.mileage),
    mileageUnknown: car.mileage == null,
    price: String(car.price),
    city: car.city === '-' ? '' : car.city,
    image: car.image,
    engine: car.specs.engine === '-' ? '' : car.specs.engine,
    displacement:
      car.specs.displacement === '-'
        ? ''
        : car.specs.displacement,
    power:
      car.specs.power === '-' ? '' : car.specs.power,
    torque:
      car.specs.torque === '-' ? '' : car.specs.torque,
    fuelType: car.specs.fuelType ?? '',
    transmission: car.specs.transmission ?? '',
    condition: car.condition ?? '',
    equipment: car.equipment || [],
    description: car.description || '',
  };
}

export function autoDescription(form: CarFormType): string {
  const bits = [
    [form.brand, form.model, form.generation].filter(Boolean).join(' '),
    form.year && `godište ${form.year}`,
    form.color && form.color.toLowerCase(),
    form.mileage && formatKm(Number(form.mileage)),
    [form.power, form.fuelType ? fuelLabel(form.fuelType) : ''].filter(Boolean).join(' '),
  ].filter(Boolean);
  return `${bits.join(' · ')}.`;
}

export function validateCarFormStep(
  form: CarFormType,
  step: FormStep,
): Partial<Record<keyof CarFormType, string>> {
  const errors = validateCarForm(form);
  const keys: (keyof CarFormType)[] = step === 1
    ? ['brand', 'model', 'year', 'bodyType', 'fuelType', 'transmission']
    : step === 2
      ? ['price', 'mileage', 'city']
      : [];
  return Object.fromEntries(keys.filter((key) => errors[key]).map((key) => [key, errors[key]])) as Partial<Record<keyof CarFormType, string>>;
}

export function validateCarForm(form: CarFormType): Partial<Record<keyof CarFormType, string>> {
  const errors: Partial<Record<keyof CarFormType, string>> = {};
  if (!form.brand.trim()) errors.brand = 'Izaberi marku.';
  if (!form.model.trim()) errors.model = 'Izaberi model.';
  if (!getSerbianPlace(form.city)) errors.city = 'Izaberi grad ili naselje iz liste.';

  const price = parseInt(form.price, 10);
  if (!form.price.trim()) errors.price = 'Unesi koliko auto vredi, otprilike.';
  else if (!Number.isFinite(price) || price <= 0) errors.price = 'Vrednost mora biti veća od nule.';
  else if (price > 1_000_000) errors.price = 'Vrednost deluje nerealno.';

  if (!form.year.trim()) {
    errors.year = 'Unesi godište.';
  } else {
    const year = parseInt(form.year, 10);
    if (!Number.isFinite(year) || year < MIN_YEAR || year > CURRENT_YEAR + 1) {
      errors.year = `Godište mora biti između ${MIN_YEAR} i ${CURRENT_YEAR + 1}.`;
    }
  }

  if (!form.bodyType) errors.bodyType = 'Izaberi tip karoserije.';
  if (!form.fuelType) errors.fuelType = 'Izaberi gorivo.';
  if (!form.transmission) errors.transmission = 'Izaberi menjač.';

  if (!form.mileageUnknown) {
    if (!form.mileage.trim()) errors.mileage = 'Unesi kilometražu ili označi da nije poznata.';
    else {
      const mileage = parseInt(form.mileage, 10);
      if (!Number.isFinite(mileage) || mileage < 0 || mileage > 2_000_000) {
        errors.mileage = 'Unesi kilometražu do 2.000.000 km ili označi da nije poznata.';
      }
    }
  }

  return errors;
}

export function formToMyGarageCar(
  form: CarFormType,
  id: string,
  imagesList?: string[],
  /** Existing car when editing — fields the form does not expose are kept. */
  base?: MyGarageCar | null,
): MyGarageCar {
  const carImages = (imagesList?.length ? imagesList : form.image ? [form.image] : [])
    .filter((image) => image && image !== LEGACY_DEFAULT_IMAGE);
  const mainImage = carImages[0] ?? '';

  const user = userStore.get();

  return {
    id,
    brand: form.brand,
    model: form.model,
    generation: form.generation || '-',
    year: parseInt(form.year, 10) || null,
    bodyType: form.bodyType as BodyType,
    color: form.color || '-',
    mileage: form.mileageUnknown ? null : parseInt(form.mileage, 10),
    price: parseInt(form.price, 10) || 0,
    city: form.city || '-',
    country: base?.country ?? 'Serbia',
    image: mainImage,
    images: carImages,

    specs: {
      engine: form.engine || '-',
      displacement: form.displacement || '-',
      cylinders: base?.specs.cylinders ?? 0,
      power: form.power || '-',
      torque: form.torque || '-',
      fuelType: form.fuelType as FuelType,
      transmission: form.transmission as Transmission,
      drivetrain: base?.specs.drivetrain ?? '-',
      topSpeed: base?.specs.topSpeed ?? '-',
      acceleration: base?.specs.acceleration ?? '-',
    },

    owner: {
      name: shortName(user.name),
      phone: user.phone,
      city: form.city || user.city || '-',
      rating: user.rating,
    },

    description: form.description.trim() || autoDescription(form),

    modifications: base?.modifications ?? [],
    securityFeatures: base?.securityFeatures ?? [],
    buildNotes: base?.buildNotes ?? [],
    estimatedValue: parseInt(form.price, 10) || 0,
    equipment: form.equipment,
    condition: form.condition ? form.condition as VehicleCondition : null,
  };
}


/**
 * A soft check, never a blocker: mileage that does not fit the car's age is
 * usually a typo (a zero too many or too few) and makes the listing look fake.
 */
export function mileageHint(form: CarFormType): string | null {
  if (form.mileageUnknown || !form.mileage.trim()) return null;
  const km = parseInt(form.mileage, 10);
  const year = parseInt(String(form.year), 10);
  if (!Number.isFinite(km) || !Number.isFinite(year)) return null;
  const age = Math.max(0, CURRENT_YEAR - year);
  if (age >= 3 && km < age * 2_000) return `Za auto iz ${year}. ovo je vrlo malo kilometara. Proveri da li fali nula.`;
  if (km > Math.max(age, 1) * 60_000) return 'Ovo je mnogo kilometara za te godine. Proveri da nije nula viška.';
  return null;
}
