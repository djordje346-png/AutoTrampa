-- Listing moderation: a third listing status, 'hidden'.
--
-- A hidden listing disappears for everyone except its owner (RLS), takes no new
-- offers (the offer guard already requires 'active') and its pending offers are
-- closed like a traded car's. It is set two ways:
--   * automatically, once three different users have reported the listing;
--   * by the operator in the Supabase dashboard (Table editor: cars.status).
-- Owners can neither hide nor un-hide a listing themselves.
-- Idempotent: safe to run more than once.

alter table public.cars add column if not exists hidden_at timestamptz;

alter table public.cars drop constraint if exists cars_status_check;
alter table public.cars add constraint cars_status_check check (status in ('active', 'traded', 'hidden'));

-- Others never see a hidden listing; the owner still does (Garaža shows a notice).
drop policy if exists "Cars are publicly readable" on public.cars;
create policy "Cars are publicly readable" on public.cars
  for select to anon, authenticated
  using (status <> 'hidden' or (select auth.uid()) = user_id);

-- Owners may switch active <-> traded, but never into or out of 'hidden'.
-- The dashboard and server code run without a signed-in user and are not affected.
create or replace function autotrampa_private.guard_car_hidden_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null
     and coalesce(current_setting('autotrampa.moderation', true), '') <> 'on'
     and new.status is distinct from old.status
     and (new.status = 'hidden' or old.status = 'hidden') then
    raise exception 'LISTING_HIDDEN' using errcode = 'P0001';
  end if;
  if new.status = 'hidden' and old.status is distinct from 'hidden' then
    new.hidden_at := now();
  elsif new.status <> 'hidden' then
    new.hidden_at := null;
  end if;
  return new;
end;
$$;
revoke all on function autotrampa_private.guard_car_hidden_status() from public, anon, authenticated;
drop trigger if exists cars_guard_hidden_status on public.cars;
create trigger cars_guard_hidden_status before update of status on public.cars
  for each row execute function autotrampa_private.guard_car_hidden_status();

-- Hiding closes pending offers exactly like marking the car traded.
create or replace function autotrampa_private.close_offers_for_inactive_car()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status in ('traded', 'hidden') and old.status = 'active' then
    update public.trade_offers set status = 'declined', updated_at = now()
      where target_car_id = new.id and status = 'pending';
    update public.trade_offers set status = 'withdrawn', updated_at = now()
      where offered_car_id = new.id and status = 'pending';
  end if;
  return new;
end;
$$;
revoke all on function autotrampa_private.close_offers_for_inactive_car() from public, anon, authenticated;
drop trigger if exists cars_close_offers_when_traded on public.cars;
create trigger cars_close_offers_when_traded after update of status on public.cars
  for each row execute function autotrampa_private.close_offers_for_inactive_car();
drop function if exists autotrampa_private.close_offers_for_traded_car();

-- Three reports from different users hide the listing until the operator looks at it.
create or replace function autotrampa_private.hide_car_after_reports()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(distinct reporter_id) from public.listing_reports where car_id = new.car_id) >= 3 then
    -- Runs inside the reporter's session, so tell the owner guard this is moderation.
    perform set_config('autotrampa.moderation', 'on', true);
    update public.cars set status = 'hidden' where id = new.car_id and status = 'active';
    perform set_config('autotrampa.moderation', '', true);
  end if;
  return new;
end;
$$;
revoke all on function autotrampa_private.hide_car_after_reports() from public, anon, authenticated;
drop trigger if exists listing_reports_auto_hide on public.listing_reports;
create trigger listing_reports_auto_hide after insert on public.listing_reports
  for each row execute function autotrampa_private.hide_car_after_reports();
