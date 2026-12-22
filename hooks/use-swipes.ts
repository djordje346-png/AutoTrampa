'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';

type SwipeResponse = {
  matched: boolean;
  new_match: boolean;
  conversation_id?: string;
};

export function useSwipes() {
  const { userId } = useAuth();
  const [reviewed, setReviewed] = useState<Map<string, boolean>>(new Map());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) {
      setReviewed(new Map());
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await getSupabase()
        .from('car_swipes')
        .select('target_car_id,liked')
        .eq('user_id', userId);

      if (!error) {
        setReviewed(new Map((data ?? []).map((row) => [row.target_car_id, row.liked])));
      }
    } catch {
      // Keep the current list when an offline refresh fails.
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const recordSwipe = useCallback(async (
    targetCarId: string,
    offeredCarId: string | null,
    liked: boolean,
  ): Promise<{ ok: true; result: SwipeResponse } | { ok: false; message: string }> => {
    if (!userId) return { ok: false, message: 'Prijavi se da sačuvaš izbor.' };

    try {
      const { data, error } = await getSupabase().rpc('swipe_car', {
        p_target_car_id: targetCarId,
        p_offered_car_id: offeredCarId,
        p_liked: liked,
      });
      if (error) return { ok: false, message: error.message };

      const result = data as SwipeResponse;
      setReviewed((previous) => new Map(previous).set(targetCarId, liked));
      return { ok: true, result };
    } catch {
      return { ok: false, message: 'Sajt trenutno nije dostupan. Pokušaj ponovo.' };
    }
  }, [userId]);

  const resetPasses = useCallback(async (): Promise<{ ok: boolean; restoredIds: string[]; message?: string }> => {
    if (!userId) return { ok: false, restoredIds: [], message: 'Nisi prijavljen.' };
    try {
      // Capture precisely which ads the user passed BEFORE clearing pass history.
      const { data: passes, error: readError } = await getSupabase()
        .from('car_swipes')
        .select('target_car_id')
        .eq('user_id', userId)
        .eq('liked', false);
      if (readError) return { ok: false, restoredIds: [], message: readError.message };

      const restoredIds = Array.from(new Set((passes ?? []).map(row => row.target_car_id)));
      if (restoredIds.length === 0) return { ok: true, restoredIds };

      const { data: deleted, error: deleteError } = await getSupabase()
        .from('car_swipes')
        .delete()
        .eq('user_id', userId)
        .eq('liked', false)
        .select('target_car_id');
      if (deleteError) return { ok: false, restoredIds: [], message: deleteError.message };
      if ((deleted?.length ?? 0) !== restoredIds.length) {
        // Do not falsely report a reset when RLS blocked or raced with a delete.
        await refresh();
        return { ok: false, restoredIds: [], message: 'Nisu obrisana sva preskakanja.' };
      }

      // Update the in-memory state immediately; do not rely on a network
      // refresh to change the rendered list. Only passed records are removed.
      setReviewed(previous => {
        const next = new Map(previous);
        for (const id of restoredIds) if (next.get(id) === false) next.delete(id);
        return next;
      });
      return { ok: true, restoredIds };
    } catch {
      return { ok: false, restoredIds: [], message: 'Veza sa bazom nije dostupna.' };
    }
  }, [userId, refresh]);

  return {
    reviewedCarIds: new Set(reviewed.keys()),
    likedCarIds: new Set(Array.from(reviewed.entries()).filter(([, liked]) => liked).map(([id]) => id)),
    loading,
    recordSwipe,
    resetPasses,
    refresh,
  };
}

