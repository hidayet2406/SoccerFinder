alter table public.profiles
  drop column if exists district,
  drop column if exists position;
