alter table public.matches
  add column if not exists needed_roles text[] not null default array['player']::text[];

update public.matches
set needed_roles = array[needed_role]
where needed_roles = array['player']::text[]
  and needed_role <> 'player';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'matches_needed_roles_valid'
      and conrelid = 'public.matches'::regclass
  ) then
    alter table public.matches
      add constraint matches_needed_roles_valid
      check (needed_roles <@ array['gk', 'def', 'fwd', 'player']::text[] and cardinality(needed_roles) > 0);
  end if;
end;
$$;
