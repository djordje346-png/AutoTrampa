-- Logic fixes. Safe to run more than once.

-- 1) Deleting a listing no longer deletes the conversations about it.
alter table public.conversations alter column car_id drop not null;
alter table public.conversations drop constraint if exists conversations_car_id_fkey;
alter table public.conversations add constraint conversations_car_id_fkey
  foreign key (car_id) references public.cars(id) on delete set null;

-- Without the listing there is no vehicle pair, so the pair key has to go too.
create or replace function autotrampa_private.release_conversation_pair()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.car_id is null then new.offered_car_id := null; end if;
  return new;
end;
$$;
revoke all on function autotrampa_private.release_conversation_pair() from public, anon, authenticated;
drop trigger if exists conversations_release_pair on public.conversations;
create trigger conversations_release_pair
  before update on public.conversations
  for each row execute function autotrampa_private.release_conversation_pair();

-- 2) A traded car no longer takes one of the three places in the garage.
create or replace function autotrampa_private.enforce_garage_limit()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  current_count integer;
begin
  -- Avoid disclosing another account's garage status before the policy runs.
  if (select auth.uid()) is distinct from new.user_id then
    return new;
  end if;
  if new.status = 'traded' then return new; end if;
  if tg_op = 'UPDATE' and old.status is distinct from 'traded' then return new; end if;

  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 9231));
  select count(*) into current_count
  from public.cars
  where user_id = new.user_id and status <> 'traded' and id <> new.id;

  if current_count >= 3 then
    raise exception using errcode = '23514', message = 'GARAGE_LIMIT_REACHED';
  end if;
  return new;
end;
$$;
revoke all on function autotrampa_private.enforce_garage_limit() from public, anon, authenticated;
drop trigger if exists cars_enforce_garage_limit_status on public.cars;
create trigger cars_enforce_garage_limit_status
  before update of status on public.cars
  for each row execute function autotrampa_private.enforce_garage_limit();

-- 3) "Preskoči" counts for the car it was made with.
alter table public.car_swipes add column if not exists passed_for uuid[] not null default '{}';
update public.car_swipes set passed_for = array[offered_car_id]
  where not liked and offered_car_id is not null and passed_for = '{}';

create or replace function autotrampa_private.swipe_car(p_target_car_id uuid, p_offered_car_id uuid, p_liked boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_target_owner uuid;
  v_offered_owner uuid;
  v_reverse_offered uuid;
  v_user_a uuid;
  v_user_b uuid;
  v_car_a uuid;
  v_car_b uuid;
  v_conversation_id uuid;
  v_match_id uuid;
  v_car_a_title text;
  v_car_b_title text;
  v_difference numeric;
begin
  if v_actor is null then raise exception using errcode = '42501', message = 'AUTHENTICATION_REQUIRED'; end if;
  select user_id into v_target_owner from public.cars where id = p_target_car_id;
  if v_target_owner is null then raise exception using errcode = 'P0002', message = 'TARGET_CAR_NOT_FOUND'; end if;
  if v_target_owner = v_actor then raise exception using errcode = '22023', message = 'CANNOT_SWIPE_OWN_CAR'; end if;
  if p_offered_car_id is not null then
    select user_id into v_offered_owner from public.cars where id = p_offered_car_id;
    if v_offered_owner is distinct from v_actor then raise exception using errcode = '42501', message = 'OFFERED_CAR_NOT_OWNED'; end if;
    if p_offered_car_id = p_target_car_id then raise exception using errcode = '22023', message = 'CARS_MUST_BE_DIFFERENT'; end if;
  end if;
  if p_liked and p_offered_car_id is null then raise exception using errcode = '22023', message = 'ADD_A_CAR_BEFORE_LIKING'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    least(v_actor, v_target_owner)::text || ':' || greatest(v_actor, v_target_owner)::text, 0));

  insert into public.car_swipes (user_id, target_car_id, offered_car_id, liked, passed_for)
  values (v_actor, p_target_car_id, p_offered_car_id, p_liked,
    case when p_liked or p_offered_car_id is null then '{}'::uuid[] else array[p_offered_car_id] end)
  on conflict (user_id, target_car_id) do update set
    offered_car_id = case when excluded.liked then excluded.offered_car_id else public.car_swipes.offered_car_id end,
    liked = public.car_swipes.liked or excluded.liked,
    passed_for = array(select distinct x from unnest(public.car_swipes.passed_for || excluded.passed_for) as x),
    updated_at = now();
  if not p_liked then return jsonb_build_object('matched', false, 'new_match', false); end if;
  select offered_car_id into v_reverse_offered from public.car_swipes
    where user_id = v_target_owner and target_car_id = p_offered_car_id and offered_car_id = p_target_car_id and liked;
  if v_reverse_offered is null then return jsonb_build_object('matched', false, 'new_match', false); end if;

  if v_actor < v_target_owner then
    v_user_a := v_actor; v_user_b := v_target_owner; v_car_a := p_offered_car_id; v_car_b := p_target_car_id;
  else
    v_user_a := v_target_owner; v_user_b := v_actor; v_car_a := p_target_car_id; v_car_b := p_offered_car_id;
  end if;
  v_conversation_id := autotrampa_private.ensure_vehicle_pair_conversation(p_target_car_id, p_offered_car_id);
  insert into public.matches (user_a_id, user_b_id, car_a_id, car_b_id, conversation_id)
    values (v_user_a, v_user_b, v_car_a, v_car_b, v_conversation_id)
    on conflict (user_a_id, user_b_id, car_a_id, car_b_id) do nothing returning id into v_match_id;
  if v_match_id is null then
    -- Old ambiguous threads stay intact; future activity for a proven pair
    -- uses the canonical pair thread without guessing where old messages belong.
    update public.matches set conversation_id = v_conversation_id
      where user_a_id = v_user_a and user_b_id = v_user_b and car_a_id = v_car_a and car_b_id = v_car_b
        and conversation_id <> v_conversation_id;
  else
    select brand || ' ' || model into v_car_a_title from public.cars where id = v_car_a;
    select brand || ' ' || model into v_car_b_title from public.cars where id = v_car_b;
    select abs(a.price - b.price) into v_difference from public.cars a, public.cars b where a.id = v_car_a and b.id = v_car_b;
    insert into public.messages (conversation_id, sender_id, kind, body) values (
      v_conversation_id, null, 'match',
      left('🎉 Imate match! Oboje ste lajkovali oglase za zamenu.' || E'\n\n'
        || v_car_a_title || ' ↔ ' || v_car_b_title || E'\n'
        || 'Razlika u oglašenim cenama: ' || round(v_difference)::text || ' €.', 1000));
  end if;
  return jsonb_build_object('matched', true, 'new_match', v_match_id is not null, 'conversation_id', v_conversation_id);
end;
$$;
