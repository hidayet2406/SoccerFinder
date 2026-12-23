-- Keep withdrawn requests for history, release accepted roster places, and
-- record a one-point profile rating penalty for accepted players who withdraw
-- within 15 minutes of kickoff.
alter table public.match_requests
  drop constraint if exists match_requests_status_check;

alter table public.match_requests
  add constraint match_requests_status_check
  check (status in ('pending', 'accepted', 'rejected', 'withdrawn'));

create table if not exists public.match_exit_penalties (
  id uuid primary key default gen_random_uuid(),
  match_request_id uuid not null unique references public.match_requests(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(3,2) not null default 1.00 check (amount > 0 and amount <= 5),
  created_at timestamptz not null default now()
);

alter table public.match_exit_penalties enable row level security;
revoke all on public.match_exit_penalties from anon, authenticated;
grant select on public.match_exit_penalties to service_role;

create or replace function public.refresh_profile_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid;
begin
  v_profile_id := case when tg_op = 'DELETE' then old.profile_id else new.profile_id end;
  update public.profiles
  set rating = greatest(
        0,
        coalesce((
          select round(avg(rating)::numeric, 2)
          from public.profile_ratings
          where profile_id = v_profile_id and is_hidden = false
        ), 5.00)
        - coalesce((select sum(amount) from public.match_exit_penalties where profile_id = v_profile_id), 0)
      ),
      updated_at = now()
  where id = v_profile_id;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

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

create or replace function public.handle_match_request_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.matches%rowtype;
begin
  if old.status = new.status then
    return new;
  end if;

  select * into v_match from public.matches where id = new.match_id;

  if old.status <> 'accepted' and new.status = 'accepted' then
    update public.matches
      set filled_players = least(max_players, filled_players + 1),
          status = case when filled_players + 1 >= max_players then 'full' else 'open' end
      where id = new.match_id;

    insert into public.notifications (user_id, type, title, message, link)
    values (new.user_id, 'request_accepted', 'Sorğunuz qəbul edildi!',
      '"' || v_match.venue || '" (' || v_match.start_time || ') oyununda yeriniz təsdiqləndi.', '/profile');
  elsif old.status = 'accepted' and new.status = 'withdrawn' then
    update public.matches
      set filled_players = greatest(0, filled_players - 1),
          status = case when status = 'full' then 'open' else status end
      where id = new.match_id;
  elsif new.status = 'rejected' then
    insert into public.notifications (user_id, type, title, message, link)
    values (new.user_id, 'request_rejected', 'Sorğu rədd edildi',
      '"' || v_match.venue || '" (' || v_match.start_time || ') oyunu üçün sorğunuz qəbul edilmədi.', '/profile');
  end if;

  return new;
end;
$$;

notify pgrst, 'reload schema';
