'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabase } from '@/lib/supabase';
import { brandLabel, modelLabel } from '@/lib/car-brands';
import { bodyLabel } from '@/lib/labels';

type Wishes = {
  money: 'none' | 'receive' | 'upgrade' | 'similar' | 'pay' | null;
  body_types: string[] | null;
  favorite_models: string[] | null;
  radius_km: number | null;
};

const MONEY = {
  none: 'Ne doplaćuje',
  receive: 'Traži jeftiniji auto i doplatu',
  upgrade: 'Traži skuplji auto, može da doplati',
  similar: 'Traži auto slične vrednosti',
  pay: 'Može da doplati',
} as const;

/** The radius every preference row starts with; on its own it is not a wish. */
const DEFAULT_RADIUS = 50;

function rows(w: Wishes) {
  const bodies = (w.body_types ?? []).map((type) => bodyLabel(type as Parameters<typeof bodyLabel>[0]));
  const models = (w.favorite_models ?? []).map((key) => {
    const [brand, model] = key.split('::');
    return `${brandLabel(brand)} ${modelLabel(model ?? '')}`.trim();
  });
  const out: [string, string][] = [];
  if (w.money) out.push(['Doplata', MONEY[w.money]]);
  if (bodies.length) out.push(['Karoserija', bodies.length >= 9 ? 'Sve vrste' : bodies.join(', ')]);
  if (models.length) out.push(['Modeli', models.join(', ')]);
  if (w.radius_km != null && (out.length || w.radius_km !== DEFAULT_RADIUS)) {
    out.push(['Udaljenost', w.radius_km >= 550 ? 'Cela Srbija' : `Do ${w.radius_km} km`]);
  }
  return out;
}

/**
 * What the owner would accept for this car. Amounts are never published (see
 * the get_public_swap_wishes migration). Renders nothing while loading or when
 * the lookup is unavailable.
 */
export default function OwnerWishes({ carId, isOwner, className }: { carId: string; isOwner: boolean; className: string }) {
  const [wishes, setWishes] = useState<Wishes | null>(null);

  useEffect(() => {
    let cancelled = false;
    setWishes(null);
    void (async () => {
      const { data, error } = await getSupabase().rpc('get_public_swap_wishes', { p_car_id: carId });
      if (!cancelled && !error && data) setWishes(data as Wishes);
    })();
    return () => { cancelled = true; };
  }, [carId]);

  if (!wishes) return null;
  const list = rows(wishes);

  return (
    <section className={className} aria-labelledby="owner-wishes-title">
      <h2 id="owner-wishes-title" className="text-lg font-semibold text-app-primary">{isOwner ? 'Šta tražiš za ovaj auto' : 'Šta vlasnik traži'}</h2>
      {list.length ? (
        <dl className="mt-2 divide-y divide-surface">
          {list.map(([label, value]) => (
            <div key={label} className="flex min-w-0 items-start justify-between gap-4 py-3 text-sm">
              <dt className="text-app-muted">{label}</dt>
              <dd className="min-w-0 break-words text-right font-semibold text-app-primary">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-app-secondary">Otvoren za ponude, bez posebnih uslova.</p>
      )}
      {isOwner && <p className="mt-2 text-xs text-app-muted">Ovo vide svi, bez iznosa. <Link href="/garage" className="font-semibold text-brand-text hover:underline">Promeni u garaži</Link></p>}
    </section>
  );
}
