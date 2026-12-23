import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { messageEmail, offerAnsweredEmail, offerCreatedEmail, type EmailContent, type OfferCarSummary } from '@/lib/server/notify-email';

/**
 * Called by database triggers (supabase/migrations/20261212210000_email_notifications.sql)
 * with { kind, id }. Loads the row with the service-role key, checks that the
 * recipient wants e-mail, and sends it through Resend.
 *
 * Server-only environment (never NEXT_PUBLIC_*):
 *   NOTIFY_SECRET              shared with the Vault secret 'notify_secret'
 *   SUPABASE_SERVICE_ROLE_KEY  Supabase → Project Settings → API
 *   RESEND_API_KEY             resend.com, with autotrampa.rs verified
 *   NOTIFY_FROM                optional, default "AutoTrampa <obavestenja@autotrampa.rs>"
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MESSAGE_THROTTLE_MINUTES = 30;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Kind = 'offer_created' | 'offer_accepted' | 'offer_declined' | 'message';
const KINDS: Kind[] = ['offer_created', 'offer_accepted', 'offer_declined', 'message'];

function authorized(header: string | null) {
  const secret = process.env.NOTIFY_SECRET;
  if (!secret || !header?.startsWith('Bearer ')) return false;
  const given = new TextEncoder().encode(header.slice(7));
  const expected = new TextEncoder().encode(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function adminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** E-mail address of the account, or null when it should not get e-mail. */
async function recipient(db: SupabaseClient, userId: string) {
  const { data: profile } = await db.from('profiles').select('email_notifications').eq('id', userId).maybeSingle();
  if (profile && profile.email_notifications === false) return null;
  const { data, error } = await db.auth.admin.getUserById(userId);
  if (error || !data.user?.email) return null;
  return data.user.email;
}

async function send(to: string, content: EmailContent) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.NOTIFY_FROM || 'AutoTrampa <obavestenja@autotrampa.rs>',
      to: [to],
      subject: content.subject,
      html: content.html,
      text: content.text,
    }),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
}

async function log(db: SupabaseClient, userId: string, kind: Kind, refId: string) {
  await db.from('email_notification_log').insert({ user_id: userId, kind, ref_id: refId });
}

async function handleOffer(db: SupabaseClient, kind: Kind, id: string) {
  const { data: offer } = await db
    .from('trade_offers')
    .select('id,sender_id,recipient_id,sender_name,recipient_name,offered_car,target_car,note,status')
    .eq('id', id)
    .maybeSingle();
  if (!offer) return 'offer not found';

  const offered = offer.offered_car as OfferCarSummary;
  const target = offer.target_car as OfferCarSummary;
  if (kind === 'offer_created') {
    if (offer.status !== 'pending') return 'offer no longer pending';
    const to = await recipient(db, offer.recipient_id);
    if (!to) return 'recipient opted out';
    await send(to, offerCreatedEmail(offer.id, offer.sender_name, offered, target, offer.note ?? ''));
    await log(db, offer.recipient_id, kind, offer.id);
    return 'sent';
  }

  const accepted = kind === 'offer_accepted';
  if (offer.status !== (accepted ? 'accepted' : 'declined')) return 'status changed again';
  const to = await recipient(db, offer.sender_id);
  if (!to) return 'sender opted out';
  await send(to, offerAnsweredEmail(offer.id, accepted, offer.recipient_name, offered, target));
  await log(db, offer.sender_id, kind, offer.id);
  return 'sent';
}

/** One e-mail per conversation per half hour is enough to bring someone back. */
async function sendMessageEmail(db: SupabaseClient, userId: string, conversationId: string, senderName: string, body: string) {
  const since = new Date(Date.now() - MESSAGE_THROTTLE_MINUTES * 60_000).toISOString();
  const { count } = await db
    .from('email_notification_log')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('kind', 'message')
    .eq('ref_id', conversationId)
    .gte('sent_at', since);
  if (count && count > 0) return 'throttled';

  const to = await recipient(db, userId);
  if (!to) return 'recipient opted out';
  await send(to, messageEmail(senderName, body, conversationId));
  await log(db, userId, 'message', conversationId);
  return 'sent';
}

async function handleMessage(db: SupabaseClient, id: string) {
  const { data: message } = await db.from('messages').select('id,conversation_id,sender_id,kind,body,read_at').eq('id', id).maybeSingle();
  if (!message) return 'message not found';
  const { data: conversation } = await db.from('conversations').select('id,buyer_id,seller_id').eq('id', message.conversation_id).maybeSingle();
  if (!conversation) return 'conversation not found';

  // Mutual interest is news to both sides and has no sender.
  if (message.kind === 'match') {
    const results: string[] = [];
    for (const userId of [conversation.buyer_id, conversation.seller_id]) {
      results.push(await sendMessageEmail(db, userId, conversation.id, 'AutoTrampa', message.body));
    }
    return results.join(', ');
  }

  const recipientId = message.sender_id === conversation.buyer_id ? conversation.seller_id : conversation.buyer_id;
  if (!recipientId || recipientId === message.sender_id) return 'no recipient';

  // A new offer writes a message too; its own e-mail already says it.
  const { count: freshOffers } = await db
    .from('trade_offers')
    .select('id', { count: 'exact', head: true })
    .eq('conversation_id', conversation.id)
    .eq('sender_id', message.sender_id)
    .gte('created_at', new Date(Date.now() - 2 * 60_000).toISOString());
  if (freshOffers && message.body.startsWith('Nudim svoj ')) return 'covered by offer e-mail';

  const { data: sender } = await db.from('profiles').select('name').eq('id', message.sender_id).maybeSingle();
  return sendMessageEmail(db, recipientId, conversation.id, sender?.name ?? '', message.body);
}

export async function POST(request: Request) {
  if (!authorized(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  let payload: { kind?: string; id?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }
  const kind = payload.kind as Kind;
  if (!KINDS.includes(kind) || !payload.id || !UUID_RE.test(payload.id)) {
    return NextResponse.json({ error: 'bad payload' }, { status: 400 });
  }
  const db = adminClient();
  if (!db) return NextResponse.json({ error: 'not configured' }, { status: 503 });

  try {
    const result = kind === 'message' ? await handleMessage(db, payload.id) : await handleOffer(db, kind, payload.id);
    return NextResponse.json({ result });
  } catch (error) {
    console.error('[notify] failed', { kind, id: payload.id, message: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'send failed' }, { status: 502 });
  }
}
