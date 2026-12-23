-- How many active offers a listing has. A number only: who offered stays private.
create or replace function public.get_offer_count(p_car_id uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.trade_offers o
  where o.target_car_id = p_car_id and o.status in ('pending', 'accepted')
    and exists (select 1 from public.cars c where c.id = p_car_id and c.status <> 'hidden');
$$;
revoke all on function public.get_offer_count(uuid) from public;
grant execute on function public.get_offer_count(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
