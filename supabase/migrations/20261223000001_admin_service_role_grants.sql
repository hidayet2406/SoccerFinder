-- The admin API uses the server-side Supabase service_role key. This role
-- bypasses RLS, but still needs PostgreSQL privileges on the tables it uses.
grant usage on schema public to service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.matches,
  public.match_requests,
  public.pitches,
  public.goalkeeper_listings,
  public.profile_ratings,
  public.notifications,
  public.admin_audit_logs,
  public.admin_notification_logs,
  public.admin_settings
to service_role;

grant usage, select on all sequences in schema public to service_role;

-- Keep future tables and sequences created by the migration owner accessible
-- to the service role used by the admin API.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
