-- Smart swaps only between active listings.
--
-- Requires cars.status from 20261208010000_trade_lifecycle_reports_limits.sql.
-- Without this, a car marked "zamenjen" still came back as a mutual match, and
-- a traded car of the caller's could still ask for matches. Same function
-- otherwise, so this is a create or replace.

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
    and c.status = 'active'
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
    and other.status = 'active'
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
