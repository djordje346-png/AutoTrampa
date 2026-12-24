'use client';

import { useEffect } from 'react';
import { createMemoryStore, usePersistentStore } from '@/lib/persistent-store';
import { getSupabase } from '@/lib/supabase';
import type { SeekerRow } from '@/lib/swap-seekers';

/** null until loaded; `available` is false while the lookup is missing or failing, and callers then show nothing. */
const seekersStore = createMemoryStore<{ rows: SeekerRow[] | null; available: boolean }>({ rows: null, available: false });
const MAX_AGE = 60_000;
let loadedAt = 0;
let loading = false;

async function load() {
  if (loading || Date.now() - loadedAt < MAX_AGE) return;
  loading = true;
  try {
    const { data, error } = await getSupabase().rpc('get_swap_seekers');
    if (error) throw error;
    seekersStore.set({ rows: (data ?? []) as SeekerRow[], available: true });
    loadedAt = Date.now();
  } catch {
    seekersStore.set({ rows: seekersStore.get().rows, available: seekersStore.get().rows !== null });
  } finally {
    loading = false;
  }
}

export function useSwapSeekers() {
  const [state] = usePersistentStore(seekersStore);
  useEffect(() => { void load(); }, []);
  return state;
}
