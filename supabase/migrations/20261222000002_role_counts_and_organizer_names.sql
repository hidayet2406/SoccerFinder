alter table public.matches
  add column if not exists needed_role_counts jsonb not null default '{}'::jsonb;

update public.matches
set needed_role_counts = jsonb_build_object(needed_role, needed_count)
where needed_role_counts = '{}'::jsonb;

update public.matches as m
set organizer_name = p.full_name
from public.profiles as p
where m.organizer_id = p.id
  and nullif(trim(p.full_name), '') is not null;
