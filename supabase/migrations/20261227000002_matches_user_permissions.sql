-- Table grants allow requests to reach RLS; owner policies still restrict each write.
grant select on table public.matches to anon, authenticated;
grant insert, update, delete on table public.matches to authenticated;
