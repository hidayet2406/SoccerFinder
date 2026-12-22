alter table public.profiles
  add column if not exists skill_level text not null default 'amateur'
  check (skill_level in ('amateur', 'intermediate', 'professional'));
