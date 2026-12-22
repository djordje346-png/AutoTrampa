-- "Šta vlasnik traži" on the listing page.
--
-- car_swap_preferences stays owner-only. This function publishes a summary of
-- one active listing's wishes and never returns an amount: a stated maximum
-- top-up or minimum cash would be used against the owner.
create or replace function public.get_public_swap_wishes(p_car_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'money', case
      when p.no_top_up then 'none'
      when p.trade_direction = 'cheaper' then 'receive'
      when p.trade_direction = 'expensive' then 'upgrade'
      when p.trade_direction = 'similar' then 'similar'
      when p.max_top_up > 0 then 'pay'
    end,
    'body_types', coalesce(to_jsonb(p.body_types), '[]'::jsonb),
    'favorite_models', coalesce(to_jsonb(p.favorite_models), '[]'::jsonb),
    'radius_km', p.radius_km
  )
  from public.cars c
  left join public.car_swap_preferences p on p.car_id = c.id
  where c.id = p_car_id and c.status = 'active';
$$;

revoke all on function public.get_public_swap_wishes(uuid) from public;
grant execute on function public.get_public_swap_wishes(uuid) to anon, authenticated;
