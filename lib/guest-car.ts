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

/**
 * Set when a signed-in visitor with a garage car describes another one on
 * /zamena: for this tab, that flow compares against the described car.
 * Everywhere else the garage car wins.
 */
const WHAT_IF_KEY = 'autotrampa_what_if';

export function setWhatIf(on: boolean) {
  try {
    if (on) sessionStorage.setItem(WHAT_IF_KEY, '1');
    else sessionStorage.removeItem(WHAT_IF_KEY);
  } catch { /* storage unavailable */ }
}

export function isWhatIf() {
  try {
    return sessionStorage.getItem(WHAT_IF_KEY) === '1';
  } catch {
    return false;
  }
}
