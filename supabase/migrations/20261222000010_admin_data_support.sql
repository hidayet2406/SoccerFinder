alter table public.profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspension_reason text;

alter table public.matches
  add column if not exists moderation_reason text;

alter table public.match_requests
  add column if not exists moderation_reason text;

alter table public.pitches
  add column if not exists status_reason text;

alter table public.goalkeeper_listings
  add column if not exists moderation_reason text;

alter table public.profile_ratings
  add column if not exists is_hidden boolean not null default false,
  add column if not exists hide_reason text;

create or replace function public.refresh_profile_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid;
begin
  v_profile_id := case when tg_op = 'DELETE' then old.profile_id else new.profile_id end;
  update public.profiles
  set rating = coalesce((select round(avg(rating)::numeric, 2) from public.profile_ratings where profile_id = v_profile_id and is_hidden = false), 5.00),
      updated_at = now()
  where id = v_profile_id;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  module text not null,
  action text not null,
  resource_id text not null default '',
  resource_label text not null default '',
  reason text not null default '',
  changed_fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_notification_logs (
  id uuid primary key default gen_random_uuid(),
  audience text not null,
  title text not null,
  message text not null,
  link text not null default '/',
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  status text not null default 'sent' check (status in ('sent', 'partial', 'failed')),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;
alter table public.admin_notification_logs enable row level security;
alter table public.admin_settings enable row level security;

revoke all on public.admin_audit_logs, public.admin_notification_logs, public.admin_settings from anon, authenticated;
grant all on public.admin_audit_logs, public.admin_notification_logs, public.admin_settings to service_role;
