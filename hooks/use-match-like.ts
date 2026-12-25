'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';
import { useAuth } from '@/hooks/use-auth';
import { useGarage } from '@/hooks/use-garage';
import type { Car } from '@/types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type RecordSwipe = (
  targetCarId: string,
  offeredCarId: string | null,
  liked: boolean,
) => Promise<{
  ok: true;
  result: { matched: boolean; new_match: boolean; conversation_id?: string };
} | { ok: false; message: string }>;
type SaveCar = (carId: string) => Promise<boolean>;

/** Match likes from every listing surface use the same persisted swipe RPC. */
export function useMatchLike(recordSwipe: RecordSwipe, saveCar: SaveCar) {
  const router = useRouter();
  const { selectedCar } = useGarage();
  const { userId, requireAuth } = useAuth();
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const likeCarRef = useRef<(target: Car) => Promise<boolean>>(async () => false);

  const likeCar = useCallback(async function likeCar(target: Car, offered = selectedCar) {
    if (!requireAuth('Prijavi se i dodaj auto da označiš da ti se oglas sviđa', () => void likeCarRef.current(target))) return false;

    if (!target.ownerId && !UUID_RE.test(target.id)) {
      const saved = await saveCar(target.id);
      if (saved) toast.success('Demo oglas je sačuvan.', { description: 'Ovo je primer vozila, pa vlasniku ništa ne stiže.' });
      else toast.error('Demo oglas nije sačuvan. Pokušaj ponovo.');
      return saved;
    }

    if (!offered) {
      toast.error('Prvo dodaj svoj auto u garažu.', {
        description: 'Za match je potreban auto koji nudiš za zamenu.',
        action: { label: 'Garaža', onClick: () => router.push('/garage') },
      });
      return false;
    }
    if (!UUID_RE.test(target.id) || !UUID_RE.test(offered.id)) {
      toast.message('Sa demo oglasom nema poklapanja.');
      return false;
    }
    if (target.ownerId === userId) {
      toast.error('Ovo je tvoj oglas.');
      return false;
    }
    if (pendingIds.has(target.id)) return false;

    setPendingIds((previous) => new Set(previous).add(target.id));
    try {
      let saved = false;
      try {
        saved = await saveCar(target.id);
      } catch {
        saved = false;
      }
      if (!saved) {
        toast.error('Oglas nije sačuvan, pa „Sviđa mi se“ nije poslato. Pokušaj ponovo.');
        return false;
      }
      const result = await recordSwipe(target.id, offered.id, true);
      if (!result.ok) {
        toast.error('Oglas je sačuvan, ali „Sviđa mi se“ nije poslato. Pokušaj ponovo.');
        return false;
      }
      if (result.result.matched) {
        window.dispatchEvent(new Event('autotrampa:messages'));
        toast.success(result.result.new_match ? 'Imate poklapanje!' : 'Već imate poklapanje!', {
          description: 'Razgovor je dostupan u Porukama.',
          action: { label: 'Otvori poruke', onClick: () => router.push('/messages') },
        });
      } else {
        toast.success('Sačuvano je da ti se sviđa.', {
          description: 'Ako se i vlasniku sviđa tvoj auto, otvoriće se razgovor u Porukama.',
        });
      }
      return true;
    } finally {
      setPendingIds((previous) => {
        const next = new Set(previous);
        next.delete(target.id);
        return next;
      });
    }
  }, [pendingIds, recordSwipe, requireAuth, router, saveCar, selectedCar, userId]);

  useEffect(() => {
    likeCarRef.current = likeCar;
  }, [likeCar]);

  return { likeCar, isLiking: (carId: string) => pendingIds.has(carId) };
}
