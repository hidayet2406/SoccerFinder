-- Allow signed-in users to access their profile through the Supabase API.
-- Row-level security policies still restrict which rows they can access.
grant usage on schema public to authenticated;
grant select, insert, update on table public.profiles to authenticated;
