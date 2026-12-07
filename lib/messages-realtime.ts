'use client';

import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';

/**
 * One shared Realtime subscription to `public.messages` for the whole app.
 *
 * Every `useMessages` instance (the footer badge, Poruke) already refreshes on
 * the `autotrampa:messages` window event, so the channel only has to fire that
 * event. A reference count keeps exactly one channel open no matter how many
 * screens are mounted. RLS decides which rows a user is sent.
 *
 * Until the `20261207190000_realtime_messages` migration is applied the channel
 * subscribes but receives nothing, and polling keeps working as before.
 */

let channel: RealtimeChannel | null = null;
let channelUserId: string | null = null;
let subscribers = 0;
let live = false;
let debounce: number | null = null;

/** True while the channel is subscribed; polling can back off meanwhile. */
export function isMessagesRealtimeLive(): boolean {
  return live;
}

function notify() {
  // A read receipt updates many rows at once; refresh once per burst.
  if (debounce !== null) window.clearTimeout(debounce);
  debounce = window.setTimeout(() => {
    debounce = null;
    window.dispatchEvent(new Event('autotrampa:messages'));
  }, 300);
}

function close() {
  if (channel) {
    try { void getSupabase().removeChannel(channel); } catch { /* already gone */ }
  }
  channel = null;
  channelUserId = null;
  live = false;
}

/** Subscribe for `userId`; returns the matching unsubscribe. */
export function subscribeMessagesRealtime(userId: string): () => void {
  subscribers += 1;
  if (channelUserId !== userId) {
    close();
    try {
      channelUserId = userId;
      channel = getSupabase()
        .channel(`messages:${userId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, notify)
        .subscribe((status) => {
          live = status === 'SUBSCRIBED';
        });
    } catch {
      // Supabase not configured or Realtime unavailable: polling remains.
      close();
    }
  }
  return () => {
    subscribers = Math.max(0, subscribers - 1);
    if (subscribers === 0) close();
  };
}
