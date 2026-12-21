import { createPersistentStore } from '@/lib/persistent-store';

/**
 * The car a visitor described on /zamena, kept so the answer is still there when
 * they come back. It is only a comparison point: nothing is saved to the account
 * and nothing is published.
 */
export interface GuestCar {
  brand: string;
  model: string;
  year: number | null;
  price: number;
}

function revive(raw: unknown): GuestCar | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.brand !== 'string' || typeof r.model !== 'string' || typeof r.price !== 'number' || r.price <= 0) return null;
  return { brand: r.brand, model: r.model, year: typeof r.year === 'number' ? r.year : null, price: r.price };
}

export const guestCarStore = createPersistentStore<GuestCar | null>('autotrampa_guest_car', null, revive);
