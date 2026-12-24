-- "Ko traži moj auto": the wishes of all active listings at once.
--
-- The same public summary get_public_swap_wishes gives for one listing, and like
-- it never an amount. Only listings whose owner named a model or a body style.
create or replace function public.get_swap_seekers()
returns table (car_id uuid, money text, body_types text[], favorite_models text[])
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
    case
      when p.no_top_up then 'none'
      when p.trade_direction = 'cheaper' then 'receive'
      when p.trade_direction = 'expensive' then 'upgrade'
      when p.trade_direction = 'similar' then 'similar'
      when p.max_top_up > 0 then 'pay'
    end,
    p.body_types,
    p.favorite_models
  from public.cars c
  join public.car_swap_preferences p on p.car_id = c.id and p.owner_id = c.user_id
  where c.status = 'active'
    and (cardinality(p.favorite_models) > 0 or cardinality(p.body_types) > 0)
  order by c.created_at desc
  limit 300;
$$;

revoke all on function public.get_swap_seekers() from public;
grant execute on function public.get_swap_seekers() to anon, authenticated;
notify pgrst, 'reload schema';
