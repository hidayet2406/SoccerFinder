create or replace function public.handle_match_request_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.matches%rowtype;
  v_role_counts jsonb;
  v_role_count integer;
  v_roles text[];
begin
  if old.status = new.status then
    return new;
  end if;

  select * into v_match from public.matches where id = new.match_id for update;
  v_role_counts := coalesce(v_match.needed_role_counts, '{}'::jsonb);
  v_role_count := greatest(0, coalesce((v_role_counts ->> new.role)::integer, 0));

  if old.status <> 'accepted' and new.status = 'accepted' then
    v_role_counts := jsonb_set(v_role_counts, array[new.role], to_jsonb(greatest(0, v_role_count - 1)), true);
    select coalesce(array_agg(key order by key), '{}'::text[]) into v_roles
    from jsonb_each_text(v_role_counts) where value::integer > 0;

    update public.matches
      set needed_role_counts = v_role_counts,
          needed_roles = v_roles,
          needed_role = coalesce(v_roles[1], new.role),
          needed_count = greatest(0, needed_count - 1),
          filled_players = least(max_players, filled_players + 1),
          status = case when filled_players + 1 >= max_players then 'full' else 'open' end
      where id = new.match_id;

    insert into public.notifications (user_id, type, title, message, link)
    values (new.user_id, 'request_accepted', 'Sorğunuz qəbul edildi!',
      '"' || v_match.venue || '" (' || v_match.start_time || ') oyununda yeriniz təsdiqləndi.', '/profile');
  elsif old.status = 'accepted' and new.status = 'withdrawn' then
    v_role_counts := jsonb_set(v_role_counts, array[new.role], to_jsonb(v_role_count + 1), true);
    select coalesce(array_agg(key order by key), '{}'::text[]) into v_roles
    from jsonb_each_text(v_role_counts) where value::integer > 0;

    update public.matches
      set needed_role_counts = v_role_counts,
          needed_roles = v_roles,
          needed_role = coalesce(v_roles[1], new.role),
          needed_count = needed_count + 1,
          filled_players = greatest(0, filled_players - 1),
          status = 'open'
      where id = new.match_id;
  elsif new.status = 'rejected' then
    insert into public.notifications (user_id, type, title, message, link)
    values (new.user_id, 'request_rejected', 'Sorğu rədd edildi',
      '"' || v_match.venue || '" (' || v_match.start_time || ') oyunu üçün sorğunuz qəbul edilmədi.', '/profile');
  end if;

  return new;
end;
$$;

drop policy if exists "match_requests_update_organizer" on public.match_requests;
create policy "match_requests_update_organizer_or_rejoin_own"
  on public.match_requests for update
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_requests.match_id and m.organizer_id = auth.uid()
    )
    or (auth.uid() = user_id and status in ('withdrawn', 'rejected'))
  )
  with check (
    exists (
      select 1 from public.matches m
      where m.id = match_requests.match_id and m.organizer_id = auth.uid()
    )
    or (auth.uid() = user_id and status = 'pending')
  );

notify pgrst, 'reload schema';
