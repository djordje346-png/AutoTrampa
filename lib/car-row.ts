import type { BodyType, Car, CarSpec, MyGarageCar } from '@/types';

/**
 * One place that turns a `public.cars` row into an app object.
 *
 * Both the garage and the marketplace used to carry their own copy of this
 * mapping, so every new column had to be added twice and the two could drift
 * apart. Anything a screen needs that is not in the row (the signed-in user's
 * own phone number, for instance) is layered on by the hook that called this.
 */

/** Fields safe to expose to visitors through the public cars table. */
export const PUBLIC_CAR_ROW_COLUMNS = [
  'id',
  'user_id',
  'brand',
  'model',
  'generation',
  'year',
  'body_type',
  'condition',
  'color',
  'mileage',
  'price',
  'city',
  'country',
  'image',
  'images',
  'specs',
  'features',
  'equipment',
  'modifications',
  'description',
  'owner_name',
  'owner_city',
  'owner_rating',
  'status',
  'created_at',
].join(',');

/** Owner-only fields live in `car_private_details`, never in public listings. */
export const CAR_PRIVATE_DETAIL_COLUMNS = 'car_id,estimated_value,security_features,build_notes';

export interface CarRow {
  id: string;
  user_id: string;
  brand: string | null;
  model: string | null;
  generation: string | null;
  year: number | null;
  body_type: string | null;
  condition: string | null;
  status?: string | null;
  color: string | null;
  mileage: number | null;
  price: number | string | null;
  city: string | null;
  country: string | null;
  image: string | null;
  images: string[] | null;
  specs: Record<string, unknown> | null;
  features: Record<string, unknown> | null;
  equipment: string[] | null;
  modifications: string | null;
  description: string | null;
  estimated_value?: number | string | null;
  security_features?: string[] | null;
  build_notes?: string[] | null;
  owner_name: string | null;
  owner_city: string | null;
  owner_rating: number | string | null;
}

const EMPTY_SPECS: CarSpec = {
  engine: '-',
  displacement: '-',
  cylinders: 0,
  power: '-',
  torque: '-',
  fuelType: null,
  transmission: null,
  drivetrain: '-',
  topSpeed: '-',
  acceleration: '-',
};

/**
 * Reads a list column that has been through two generations of storage: newer
 * rows hold a jsonb array (or a JSON string), older ones free text with one
 * item per line.
 */
export function rowList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  if (typeof value === 'number') return [];
  if (typeof value !== 'string' || !value.trim()) return [];

  if (value.trim().startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string');
      }
    } catch {
      // Not JSON after all — fall through to the free-text format.
    }
  }

  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function fromFeatures(row: CarRow, key: string): string[] {
  const features = row.features;
  if (!features || typeof features !== 'object') return [];
  return stringArray((features as Record<string, unknown>)[key]);
}

function toNumber(value: number | string | null | undefined, fallback = 0): number {
  const parsed = typeof value === 'string' ? Number(value) : (value ?? NaN);
  return Number.isFinite(parsed) ? Number(parsed) : fallback;
}

function imagesOf(row: CarRow): string[] | undefined {
  const images = Array.isArray(row.images)
    ? row.images.filter((item): item is string => typeof item === 'string' && Boolean(item))
    : [];
  if (images.length) return images;
  return row.image ? [row.image] : undefined;
}

/** A field the form left empty is stored as '-' — never show that literally. */
export function displayValue(value: string | null | undefined): string {
  const trimmed = (value ?? '').trim();
  return trimmed === '' || trimmed === '-' ? '' : trimmed;
}

/** Renders the sub-line under a listing title, e.g. "E60 · Sapphire Black". */
export function carSubtitle(car: { generation?: string | null; color?: string | null; year?: number | null }): string {
  const generation = displayValue(car.generation);
  const distinctGeneration = generation === String(car.year ?? '') ? '' : generation;
  return [distinctGeneration, displayValue(car.color)].filter(Boolean).join(' · ');
}

/** Shared projection: everything except the fields only the owner may see. */
function baseFields(row: CarRow) {
  const images = imagesOf(row);
  return {
    id: String(row.id),
    ownerId: String(row.user_id ?? ''),
    brand: row.brand ?? '',
    model: row.model ?? '',
    generation: row.generation ?? '-',
    year: row.year != null && row.year > 0 ? row.year : null,
    bodyType: (row.body_type ?? null) as BodyType | null,
    color: row.color ?? '-',
    mileage: row.mileage,
    price: toNumber(row.price),
    city: row.city ?? '-',
    country: row.country ?? 'Serbia',
    // The form stores the user-selected cover first in `images`. Prefer that
    // ordered value so the feed and detail view agree on the cover photo.
    image: images?.[0] ?? row.image ?? '',
    images,
    specs: { ...EMPTY_SPECS, ...((row.specs ?? {}) as Partial<CarSpec>) },
    owner: {
      name: row.owner_name || 'Korisnik',
      // Never carried on a listing: the phone lives in the private profile row.
      phone: '',
      city: row.owner_city ?? row.city ?? '-',
      rating: toNumber(row.owner_rating, 0),
    },
    description: row.description ?? '',
    modifications: rowList(row.modifications),
    equipment: row.equipment ? stringArray(row.equipment) : undefined,
    condition: (row.condition ?? null) as Car['condition'],
    status: (row.status === 'traded' || row.status === 'hidden' ? row.status : 'active') as Car['status'],
  };
}

/** A public listing. */
export function rowToCar(row: CarRow): Car {
  return baseFields(row);
}

/** The signed-in user's own car: same shape plus the private garage fields. */
export function rowToGarageCar(
  row: CarRow,
  privateDetails?: Pick<CarRow, 'estimated_value' | 'security_features' | 'build_notes'>,
): MyGarageCar {
  return {
    ...baseFields(row),
    securityFeatures: privateDetails?.security_features ?? fromFeatures(row, 'securityFeatures'),
    buildNotes: privateDetails?.build_notes ?? fromFeatures(row, 'buildNotes'),
    estimatedValue: toNumber(privateDetails?.estimated_value),
  };
}
