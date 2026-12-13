-- E-mail notifications for offers and messages.
--
-- Database triggers call the app's /api/notify route over HTTPS (pg_net) with
-- only the row id; the route loads the details with the service-role key and
-- sends the e-mail. The route URL and shared secret live in Supabase Vault, so
-- nothing secret is in this file. Until both Vault secrets exist the triggers
-- do nothing, so this migration is safe to apply before e-mail is set up:
--
--   select vault.create_secret('https://www.autotrampa.rs/api/notify', 'notify_url');
--   select vault.create_secret('<same value as NOTIFY_SECRET on Vercel>', 'notify_secret');
--
-- Idempotent: safe to run more than once.

create extension if not exists pg_net with schema extensions;

-- Opt-out switch, on by default; the owner can change it from Profil.
alter table public.profiles add column if not exists email_notifications boolean not null default true;
grant update (email_notifications) on table public.profiles to authenticated;

-- What was sent, so message e-mails can be throttled per conversation.
-- Only the server (service role) reads or writes it.
create table if not exists public.email_notification_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  ref_id uuid,
  sent_at timestamptz not null default now()
);
create index if not exists email_notification_log_lookup_idx
  on public.email_notification_log (user_id, kind, ref_id, sent_at desc);
alter table public.email_notification_log enable row level security;
revoke all on table public.email_notification_log from public, anon, authenticated;

create or replace function autotrampa_private.notify_app(p_kind text, p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'notify_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'notify_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('kind', p_kind, 'id', p_id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    timeout_milliseconds := 5000
  );
exception when others then
  -- E-mail is best effort: never block the offer or message that triggered it.
  raise warning 'notify_app failed: %', sqlerrm;
end;
$$;
revoke all on function autotrampa_private.notify_app(text, uuid) from public, anon, authenticated;

create or replace function autotrampa_private.notify_offer_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform autotrampa_private.notify_app('offer_created', new.id);
  elsif new.status is distinct from old.status and new.status in ('accepted', 'declined') and old.status = 'pending' then
    perform autotrampa_private.notify_app('offer_' || new.status, new.id);
  end if;
  return new;
end;
$$;
revoke all on function autotrampa_private.notify_offer_change() from public, anon, authenticated;
drop trigger if exists trade_offers_notify on public.trade_offers;
create trigger trade_offers_notify after insert or update of status on public.trade_offers
  for each row execute function autotrampa_private.notify_offer_change();

create or replace function autotrampa_private.notify_message()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform autotrampa_private.notify_app('message', new.id);
  return new;
end;
$$;
revoke all on function autotrampa_private.notify_message() from public, anon, authenticated;
drop trigger if exists messages_notify on public.messages;
create trigger messages_notify after insert on public.messages
  for each row execute function autotrampa_private.notify_message();
