create or replace function public.submit_profile_rating(p_profile_id uuid, p_rating integer)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rater_id uuid := auth.uid();
  v_rating numeric(3, 2);
begin
  if v_rater_id is null then
    raise exception 'Authentication required';
  end if;
  if p_profile_id = v_rater_id then
    raise exception 'You cannot rate your own profile';
  end if;
  if p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5';
  end if;
  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'Profile not found';
  end if;

  insert into public.profile_ratings (profile_id, rater_id, rating, updated_at)
  values (p_profile_id, v_rater_id, p_rating, now())
  on conflict (profile_id, rater_id)
  do update set rating = excluded.rating, updated_at = now();

  select rating into v_rating from public.profiles where id = p_profile_id;
  return v_rating;
end;
$$;

revoke all on function public.submit_profile_rating(uuid, integer) from public, anon;
grant execute on function public.submit_profile_rating(uuid, integer) to authenticated;

create or replace function public.get_my_profile_rating(p_profile_id uuid)
returns integer
language sql
security definer
set search_path = public
as $$
  select rating
  from public.profile_ratings
  where profile_id = p_profile_id and rater_id = auth.uid()
  limit 1;
$$;

revoke all on function public.get_my_profile_rating(uuid) from public, anon;
grant execute on function public.get_my_profile_rating(uuid) to authenticated;
