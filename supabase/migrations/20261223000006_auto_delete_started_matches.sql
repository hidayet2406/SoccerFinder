-- Remove games automatically once their local Baku kickoff time has arrived.
-- Supabase Cron runs this once per minute; deleting a match cascades to its
-- match requests through the existing foreign key.
create extension if not exists pg_cron with schema pg_catalog;

create or replace function public.delete_started_matches()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  delete from public.matches
  where (match_date + start_time::time) at time zone 'Asia/Baku' <= now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.delete_started_matches() from public, anon, authenticated;

select cron.schedule(
  'soccerfinder-delete-started-matches',
  '* * * * *',
  'select public.delete_started_matches();'
);
