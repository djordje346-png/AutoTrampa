import { brandLabel, modelFamily, modelLabel, sameBrand } from '@/lib/car-brands';
import { BODY_LABELS } from '@/lib/labels';
import { TRADE_TOLERANCE } from '@/lib/trade';
import type { BodyType, Car } from '@/types';

/** One row of get_swap_seekers: what the owner of a listing would take for it. */
export type SeekerRow = {
  car_id: string;
  money: 'none' | 'receive' | 'upgrade' | 'similar' | 'pay' | null;
  body_types: string[] | null;
  favorite_models: string[] | null;
};

export type Seeker = {
  car: Car;
  /** They named this very model; otherwise only its body style. */
  exact: boolean;
  /** "Traži Volkswagen Golf" or "Traži karavan". */
  wants: string;
};

type Offered = { brand: string; model: string; price: number };

/** "Similar value" is a band, not exact money: within 1.000 € or 10 %, whichever is wider. */
export function similarBand(price: number) {
  return Math.max(1000, Math.round(price * 0.1));
}

/** Whether the owner's stated direction allows this price gap (gap = theirs - mine). */
function moneyFits(money: SeekerRow['money'], gap: number, myPrice: number) {
  switch (money) {
    case 'none': return gap >= -TRADE_TOLERANCE;
    case 'receive': return gap > TRADE_TOLERANCE;
    case 'upgrade': return gap < -TRADE_TOLERANCE;
    case 'similar': return Math.abs(gap) <= similarBand(myPrice);
    default: return true;
  }
}

/** Owners whose stated wishes the offered car meets: those who named the model first, then the closest value. */
export function findSeekers(mine: Offered, body: BodyType | null, cars: Car[], rows: SeekerRow[], userId: string | null): Seeker[] {
  const byId = new Map(cars.map((car) => [car.id, car]));
  const family = modelFamily(mine.brand, mine.model);
  const found: Seeker[] = [];
  for (const row of rows) {
    const car = byId.get(row.car_id);
    if (!car || (userId && car.ownerId === userId)) continue;
    if (!moneyFits(row.money, car.price - mine.price, mine.price)) continue;
    const named = (row.favorite_models ?? []).find((key) => {
      const [brand, model = ''] = key.split('::');
      return sameBrand(brand, mine.brand) && modelFamily(brand, model) === family;
    });
    if (named) {
      const [brand, model = ''] = named.split('::');
      found.push({ car, exact: true, wants: `Traži ${brandLabel(brand)} ${modelLabel(model)}` });
    } else if (body && row.body_types?.includes(body) && row.body_types.length < 9) {
      found.push({ car, exact: false, wants: `Traži: ${BODY_LABELS[body].toLocaleLowerCase('sr')}` });
    }
  }
  return found.sort((a, b) => Number(b.exact) - Number(a.exact) || Math.abs(a.car.price - mine.price) - Math.abs(b.car.price - mine.price));
}

/** The usual body style of a model, judged by the listings on the site. */
export function likelyBody(brand: string, model: string, cars: Car[]): BodyType | null {
  const family = modelFamily(brand, model);
  const counts = new Map<BodyType, number>();
  for (const car of cars) {
    if (car.bodyType && sameBrand(car.brand, brand) && modelFamily(car.brand, car.model) === family) counts.set(car.bodyType, (counts.get(car.bodyType) ?? 0) + 1);
  }
  return Array.from(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** "1 vlasnik traži", "3 vlasnika traže", "5 vlasnika traži", "21 vlasnik traži". */
export function ownersWord(count: number) {
  const ten = count % 10;
  const hundred = count % 100;
  if (ten === 1 && hundred !== 11) return 'vlasnik traži';
  if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return 'vlasnika traže';
  return 'vlasnika traži';
}
