grant usage on schema public to anon, authenticated;
grant select on table public.matches to anon, authenticated;

drop policy if exists "matches_select_all" on public.matches;
create policy "matches_select_all"
  on public.matches
  for select
  to anon, authenticated
  using (true);
