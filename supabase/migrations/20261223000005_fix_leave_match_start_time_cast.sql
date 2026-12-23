-- matches.start_time is stored as text in the live schema, so cast it to time
-- before combining it with match_date.
create or replace function public.leave_match_request(p_request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_request public.match_requests%rowtype;
  v_match public.matches%rowtype;
  v_kickoff timestamptz;
  v_apply_penalty boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select r.* into v_request
  from public.match_requests r
  where r.id = p_request_id and r.user_id = v_user_id
  for update;

  if not found then
    raise exception 'Match request not found';
  end if;
  if v_request.status not in ('pending', 'accepted') then
    raise exception 'This request cannot be withdrawn';
  end if;

  select m.* into v_match
  from public.matches m
  where m.id = v_request.match_id
  for update;

  v_kickoff := (v_match.match_date + v_match.start_time::time) at time zone 'Asia/Baku';
  if v_kickoff <= now() then
    raise exception 'The match has already started';
  end if;

  v_apply_penalty := v_request.status = 'accepted'
    and v_kickoff - now() <= interval '15 minutes';

  update public.match_requests
  set status = 'withdrawn', updated_at = now()
  where id = v_request.id;

  if v_apply_penalty then
    insert into public.match_exit_penalties (match_request_id, profile_id, amount)
    values (v_request.id, v_user_id, 1.00)
    on conflict (match_request_id) do nothing;

    update public.profiles p
    set rating = greatest(
          0,
          coalesce((
            select round(avg(rating)::numeric, 2)
            from public.profile_ratings
            where profile_id = v_user_id and is_hidden = false
          ), 5.00)
          - coalesce((select sum(amount) from public.match_exit_penalties where profile_id = v_user_id), 0)
        ),
        updated_at = now()
    where p.id = v_user_id;
  end if;

  return v_apply_penalty;
end;
$$;

revoke all on function public.leave_match_request(uuid) from public, anon;
grant execute on function public.leave_match_request(uuid) to authenticated;

notify pgrst, 'reload schema';
