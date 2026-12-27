-- Keep started matches for admin history and record the automatic status change.
create or replace function public.complete_started_matches()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_completed integer;
begin
  with completed as (
    update public.matches
    set status = 'completed'
    where status in ('open', 'full')
      and (match_date + start_time::time) at time zone 'Asia/Baku' <= now()
    returning id, venue
  ), logged as (
    insert into public.admin_audit_logs (
      actor,
      module,
      action,
      resource_id,
      resource_label,
      reason
    )
    select
      'system',
      'matches',
      'auto_complete',
      id::text,
      venue,
      'Match kickoff time passed; retained as completed.'
    from completed
    returning id
  )
  select count(*) into v_completed from logged;

  return v_completed;
end;
$$;

revoke all on function public.complete_started_matches() from public, anon, authenticated;

select cron.unschedule(jobid)
from cron.job
where jobname = 'soccerfinder-delete-started-matches';

select cron.schedule(
  'soccerfinder-complete-started-matches',
  '* * * * *',
  'select public.complete_started_matches();'
);

drop function public.delete_started_matches();
