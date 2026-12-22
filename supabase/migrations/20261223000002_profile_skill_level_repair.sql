-- Ensure the live profile table supports the skill level saved by /api/profile.
alter table public.profiles
  add column if not exists skill_level text;

update public.profiles
set skill_level = case
  when skill_level in ('amateur', 'intermediate', 'professional') then skill_level
  else 'amateur'
end;

alter table public.profiles
  alter column skill_level set default 'amateur',
  alter column skill_level set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_skill_level_check'
  ) then
    alter table public.profiles
      add constraint profiles_skill_level_check
      check (skill_level in ('amateur', 'intermediate', 'professional'));
  end if;
end;
$$;

notify pgrst, 'reload schema';
