alter table public.matches
  add column if not exists required_skill_level text not null default 'amateur'
  check (required_skill_level in ('amateur', 'intermediate', 'professional'));
