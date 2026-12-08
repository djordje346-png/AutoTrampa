-- Trade lifecycle, listing reports and abuse limits.
-- Additive: existing rows keep working; every new column has a default.

-- 1. Listing status --------------------------------------------------------
-- A car stays in the owner's garage after a swap but leaves the marketplace.
alter table public.cars add column if not exists status text not null default 'active';
alter table public.cars add column if not exists traded_at timestamptz;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cars_status_check' and conrelid = 'public.cars'::regclass) then
    alter table public.cars add constraint cars_status_check check (status in ('active', 'traded'));
  end if;
end $$;
-- Column-level grants: cars uses per-column privileges (see 20261009125119).
grant select (status, traded_at) on table public.cars to anon, authenticated;
grant update (status, traded_at) on table public.cars to authenticated;
create index if not exists cars_status_created_idx on public.cars (status, created_at desc);

-- When a car is marked traded, close the pending offers that involve it.
create or replace function autotrampa_private.close_offers_for_traded_car()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'traded' and old.status is distinct from 'traded' then
    update public.trade_offers set status = 'declined', updated_at = now()
      where target_car_id = new.id and status = 'pending';
    update public.trade_offers set status = 'withdrawn', updated_at = now()
      where offered_car_id = new.id and status = 'pending';
  end if;
  return new;
end; $$;
revoke all on function autotrampa_private.close_offers_for_traded_car() from public, anon, authenticated;
drop trigger if exists cars_close_offers_when_traded on public.cars;
create trigger cars_close_offers_when_traded after update of status on public.cars
  for each row execute function autotrampa_private.close_offers_for_traded_car();

-- 2. Accepting an offer ----------------------------------------------------
do $$
declare constraint_name text;
begin
  for constraint_name in
    select conname from pg_constraint
    where conrelid = 'public.trade_offers'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%withdrawn%'
  loop
    execute format('alter table public.trade_offers drop constraint %I', constraint_name);
  end loop;
end $$;
alter table public.trade_offers add constraint trade_offers_status_check
  check (status in ('pending', 'accepted', 'declined', 'withdrawn'));

create or replace function autotrampa_private.update_trade_offer(p_offer_id uuid,p_action text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); offer public.trade_offers%rowtype;
begin
  if actor is null then raise exception using errcode='42501',message='AUTHENTICATION_REQUIRED'; end if;
  select * into offer from public.trade_offers where id=p_offer_id for update;
  if not found or actor not in (offer.sender_id,offer.recipient_id) then raise exception using errcode='42501',message='OFFER_NOT_ACCESSIBLE'; end if;
  if p_action='read' and actor=offer.recipient_id then
    update public.trade_offers set recipient_read_at=coalesce(recipient_read_at,now()) where id=offer.id;
  elsif p_action='accept' and actor=offer.recipient_id and offer.status='pending' then
    update public.trade_offers set status='accepted',recipient_read_at=coalesce(recipient_read_at,now()),updated_at=now() where id=offer.id;
  elsif p_action='decline' and actor=offer.recipient_id and offer.status in ('pending','accepted') then
    update public.trade_offers set status='declined',recipient_read_at=coalesce(recipient_read_at,now()),updated_at=now() where id=offer.id;
  elsif p_action='withdraw' and actor=offer.sender_id and offer.status in ('pending','accepted') then
    update public.trade_offers set status='withdrawn',updated_at=now() where id=offer.id;
  else raise exception using errcode='22023',message='OFFER_ACTION_NOT_ALLOWED';
  end if;
  return true;
end; $$;

-- An accepted offer still needs its conversation.
create or replace function autotrampa_private.open_offer_conversation(p_offer_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); offer public.trade_offers%rowtype; thread_id uuid;
begin
  if actor is null then raise exception using errcode='42501',message='AUTHENTICATION_REQUIRED'; end if;
  select * into offer from public.trade_offers where id=p_offer_id for update;
  if not found or actor not in (offer.sender_id,offer.recipient_id) then raise exception using errcode='42501',message='OFFER_NOT_ACCESSIBLE'; end if;
  if offer.status not in ('pending','accepted') or offer.target_car_id is null or offer.offered_car_id is null then
    raise exception using errcode='22023',message='OFFER_NOT_ACTIVE';
  end if;
  if not exists(select 1 from public.cars where id=offer.offered_car_id and user_id=offer.sender_id)
    or not exists(select 1 from public.cars where id=offer.target_car_id and user_id=offer.recipient_id) then
    raise exception using errcode='22023',message='OFFER_NOT_ACTIVE';
  end if;
  if actor=offer.sender_id then
    thread_id:=autotrampa_private.ensure_vehicle_pair_conversation(offer.target_car_id,offer.offered_car_id);
  else
    thread_id:=autotrampa_private.ensure_vehicle_pair_conversation(offer.offered_car_id,offer.target_car_id);
  end if;
  update public.conversations set buyer_archived=false,seller_archived=false,trade_summary='Doplata po dogovoru' where id=thread_id;
  update public.trade_offers set conversation_id=thread_id,
    recipient_read_at=case when actor=recipient_id then coalesce(recipient_read_at,now()) else recipient_read_at end
    where id=offer.id;
  return thread_id;
end; $$;

-- 3. Abuse limits ----------------------------------------------------------
-- Offers: only for active listings, at most 20 per sender per 24 hours.
create or replace function autotrampa_private.guard_trade_offer_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.cars where id = new.target_car_id and status <> 'active')
    or exists (select 1 from public.cars where id = new.offered_car_id and status <> 'active') then
    raise exception using errcode='22023', message='CAR_NOT_ACTIVE';
  end if;
  if (select count(*) from public.trade_offers
      where sender_id = new.sender_id and created_at > now() - interval '24 hours') >= 20 then
    raise exception using errcode='P0001', message='RATE_LIMITED';
  end if;
  return new;
end; $$;
revoke all on function autotrampa_private.guard_trade_offer_insert() from public, anon, authenticated;
drop trigger if exists trade_offers_guard_insert on public.trade_offers;
create trigger trade_offers_guard_insert before insert on public.trade_offers
  for each row execute function autotrampa_private.guard_trade_offer_insert();

-- Messages: at most 60 per sender per 10 minutes (system match messages have no sender).
create or replace function autotrampa_private.guard_message_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.sender_id is not null and (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '10 minutes') >= 60 then
    raise exception using errcode='P0001', message='RATE_LIMITED';
  end if;
  return new;
end; $$;
revoke all on function autotrampa_private.guard_message_insert() from public, anon, authenticated;
drop trigger if exists messages_guard_insert on public.messages;
create trigger messages_guard_insert before insert on public.messages
  for each row execute function autotrampa_private.guard_message_insert();

-- 4. Listing reports -------------------------------------------------------
-- Read by the operator in the Supabase dashboard; users can only file them.
create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('fake', 'wrong_info', 'traded', 'spam', 'other')),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (car_id, reporter_id)
);
create index if not exists listing_reports_car_idx on public.listing_reports (car_id, created_at desc);
alter table public.listing_reports enable row level security;
revoke all on table public.listing_reports from public, anon, authenticated;
grant insert (car_id, reason, note) on table public.listing_reports to authenticated;
drop policy if exists "Users can report other owners' listings" on public.listing_reports;
create policy "Users can report other owners' listings" on public.listing_reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and not exists (select 1 from public.cars where id = car_id and user_id = (select auth.uid()))
  );
