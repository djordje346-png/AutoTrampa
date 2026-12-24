'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ChevronRight, UserRoundSearch } from 'lucide-react';
import { useSwapSeekers } from '@/hooks/use-swap-seekers';
import { setWhatIf } from '@/lib/guest-car';
import { findSeekers, ownersWord } from '@/lib/swap-seekers';
import type { Car } from '@/types';

/** The way into "Ko traži moj auto", always beside the car it is about. Nothing while the lookup is unavailable. */
export function SeekersLink({ car, cars, userId, onOpen, always = false }: {
  car: Car;
  cars: Car[];
  userId: string | null;
  onOpen?: () => void;
  /** Keep the entry when nobody is looking yet (Garaža); the feed shows it only as news. */
  always?: boolean;
}) {
  const { rows, available } = useSwapSeekers();
  const count = useMemo(() => (rows ? findSeekers(car, car.bodyType ?? null, cars, rows, userId).length : 0), [rows, car, cars, userId]);
  if (!available || (!count && !always)) return null;

  return (
    <Link href="/zamena?prikaz=traze" onClick={() => { setWhatIf(false); onOpen?.(); }}
      className={`control-focus flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3.5 text-[14px] text-app-primary transition-colors ${count ? 'border-brand-500/40 bg-brand-500/10 hover:bg-brand-500/15' : 'border-surface bg-elevated hover:bg-hover-surface'}`}>
      <UserRoundSearch size={19} className={`shrink-0 ${count ? 'text-brand-text' : 'text-app-muted'}`} aria-hidden="true" />
      <span className="min-w-0 flex-1 leading-snug">{count ? <><strong>{count} {ownersWord(count)}</strong> auto kao tvoj</> : 'Ko traži ovaj auto?'}</span>
      <ChevronRight size={18} className="shrink-0 text-app-muted" aria-hidden="true" />
    </Link>
  );
}
