-- Table grants are required in addition to the RLS policies. Those policies
-- continue to restrict each signed-in user to permitted requests.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.match_requests to authenticated;

notify pgrst, 'reload schema';
