'use client';

import { useEffect, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { getSupabase } from '@/lib/supabase';
import { UUID_RE } from '@/lib/trade-offers';

const word = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? 'ponuda' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'ponude' : 'ponuda');

/**
 * "3 ponude za zamenu" on a listing. Shows nothing for zero, for demo listings
 * and while the database has no `get_offer_count` yet.
 */
export function OfferCount({ carId }: { carId: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!UUID_RE.test(carId)) return;
    let stale = false;
    const load = async () => {
      try {
        const { data, error } = await getSupabase().rpc('get_offer_count', { p_car_id: carId });
        if (!stale && !error && typeof data === 'number') setCount(data);
      } catch { /* The listing works without the number. */ }
    };
    void load();
    window.addEventListener('autotrampa:offers', load);
    return () => {
      stale = true;
      window.removeEventListener('autotrampa:offers', load);
    };
  }, [carId]);
  if (count < 1) return null;
  return (
    <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-app-secondary">
      <ArrowLeftRight size={15} className="shrink-0 text-brand-text" aria-hidden="true" />
      {count} {word(count)} za zamenu
    </p>
  );
}
