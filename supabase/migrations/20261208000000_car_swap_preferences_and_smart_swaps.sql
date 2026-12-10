-- Per-car swap preferences and the smart-swap matcher.
--
-- Both already exist in the live project, created outside this folder; this
-- migration records them so a database rebuilt from supabase/migrations/ has
-- them too. Definitions are taken verbatim from the live schema (2026-12-10).
-- Everything is idempotent, so running it against the live database changes
-- nothing structural.

create table if not exists public.car_swap_preferences (
  car_id uuid not null,
  owner_id uuid not null,
  favorite_models text[] not null default '{}'::text[],
  trade_direction text not null default 'all'::text,
  max_top_up numeric,
  no_top_up boolean not null default false,
  min_received numeric not null default 0,
  radius_km integer not null default 50,
  body_types text[] not null default '{}'::text[],
  updated_at timestamp with time zone not null default now(),
  city_lat double precision,
  city_lon double precision,
  constraint car_swap_preferences_pkey primary key (car_id),
  constraint car_swap_preferences_car_id_fkey foreign key (car_id) references public.cars(id) on delete cascade,
  constraint car_swap_preferences_owner_id_fkey foreign key (owner_id) references public.profiles(id) on delete cascade,
  constraint car_swap_preferences_city_lat_check check (city_lat >= -90 and city_lat <= 90),
  constraint car_swap_preferences_city_lon_check check (city_lon >= -180 and city_lon <= 180),
  constraint car_swap_preferences_max_top_up_check check (max_top_up is null or (max_top_up >= 0 and max_top_up <= 100000)),
  constraint car_swap_preferences_min_received_check check (min_received >= 0 and min_received <= 100000),
  constraint car_swap_preferences_radius_km_check check (radius_km >= 0 and radius_km <= 1000),
  constraint car_swap_preferences_trade_direction_check check (trade_direction = any (array['all', 'similar', 'cheaper', 'expensive'])),
  constraint favorite_models_max_five check (cardinality(favorite_models) <= 5)
);

-- Owners only: preferences reveal budgets, so they are never public.
alter table public.car_swap_preferences enable row level security;
revoke all on public.car_swap_preferences from public, anon;
grant select, insert, update, delete on public.car_swap_preferences to authenticated;

drop policy if exists owner_reads_own_car_preferences on public.car_swap_preferences;
create policy owner_reads_own_car_preferences on public.car_swap_preferences
  for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists owner_inserts_car_preferences on public.car_swap_preferences;
create policy owner_inserts_car_preferences on public.car_swap_preferences
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.cars c where c.id = car_swap_preferences.car_id and c.user_id = (select auth.uid()))
  );

drop policy if exists owner_updates_car_preferences on public.car_swap_preferences;
create policy owner_updates_car_preferences on public.car_swap_preferences
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.cars c where c.id = car_swap_preferences.car_id and c.user_id = (select auth.uid()))
  );

drop policy if exists owner_deletes_car_preferences on public.car_swap_preferences;
create policy owner_deletes_car_preferences on public.car_swap_preferences
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Mutual matches for one of the caller's cars: both sides list each other's
-- brand::model as a favourite and both sides' price rules hold. Security
-- definer so it can read the other owner's preferences, which RLS hides; it
-- returns only car ids and a score, never the preferences themselves.
create or replace function public.find_smart_swaps(p_my_car_id uuid, p_limit integer default 30)
returns table(car_id uuid, match_score integer)
language sql
stable security definer
set search_path to ''
as $function$
with mine as (
  select c.id, c.user_id, c.brand, c.model, c.price, c.body_type,
         p.favorite_models, p.trade_direction, p.max_top_up, p.no_top_up,
         p.min_received, p.body_types, p.radius_km, p.city_lat, p.city_lon
  from public.cars c
  join public.car_swap_preferences p on p.car_id = c.id and p.owner_id = c.user_id
  where c.id = p_my_car_id and c.user_id = (select auth.uid())
    and cardinality(p.favorite_models) > 0
),
possible as (
  select other.id as target_id,
         other.body_type as target_body,
         m.body_types as my_bodies,
         geo.distance_km,
         case when m.body_type = any(target.body_types) then 1 else 0 end as their_body_match
  from mine m
  join public.cars other on other.user_id <> m.user_id and other.price > 0
  join public.car_swap_preferences target
    on target.car_id = other.id and target.owner_id = other.user_id
  cross join lateral (
    select case
      when m.city_lat is null or m.city_lon is null
        or target.city_lat is null or target.city_lon is null then null::double precision
      else 6371.0 * 2.0 * asin(least(1.0, sqrt(
        power(sin(radians(target.city_lat - m.city_lat)/2), 2) +
        cos(radians(m.city_lat)) * cos(radians(target.city_lat)) *
        power(sin(radians(target.city_lon - m.city_lon)/2), 2)
      )))
    end as distance_km
  ) geo
  where cardinality(target.favorite_models) > 0
    and exists (
      select 1 from unnest(m.favorite_models) fav
      where lower(trim(fav)) = lower(trim(other.brand || '::' || other.model))
    )
    and exists (
      select 1 from unnest(target.favorite_models) fav
      where lower(trim(fav)) = lower(trim(m.brand || '::' || m.model))
    )
    and (m.trade_direction = 'all'
      or (m.trade_direction = 'similar' and abs(other.price-m.price) <= 200)
      or (m.trade_direction = 'expensive' and other.price-m.price > 200)
      or (m.trade_direction = 'cheaper' and m.price-other.price > 200))
    and (target.trade_direction = 'all'
      or (target.trade_direction = 'similar' and abs(m.price-other.price) <= 200)
      or (target.trade_direction = 'expensive' and m.price-other.price > 200)
      or (target.trade_direction = 'cheaper' and other.price-m.price > 200))
    and (other.price <= m.price + 200 or
      (not m.no_top_up and m.max_top_up is not null and other.price-m.price <= m.max_top_up))
    and (m.price <= other.price + 200 or
      (not target.no_top_up and target.max_top_up is not null and m.price-other.price <= target.max_top_up))
    and (other.price >= m.price or m.price-other.price >= m.min_received)
    and (m.price >= other.price or other.price-m.price >= target.min_received)
    and (geo.distance_km is null or
      (geo.distance_km <= m.radius_km and geo.distance_km <= target.radius_km))
)
select p.target_id as car_id,
       (80
        + case when p.distance_km is not null and p.distance_km <= 50 then 10
               when p.distance_km is not null and p.distance_km <= 150 then 5 else 0 end
        + case when cardinality(p.my_bodies) > 0 and p.target_body = any(p.my_bodies) then 5 else 0 end
        + case when p.their_body_match = 1 then 5 else 0 end)::integer as match_score
from possible p
order by match_score desc, p.target_id
limit least(greatest(coalesce(p_limit,30),1),50)
$function$;

revoke all on function public.find_smart_swaps(uuid, integer) from public, anon;
grant execute on function public.find_smart_swaps(uuid, integer) to authenticated;
