create table if not exists public.profile_ratings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  rater_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_ratings_one_per_rater unique (profile_id, rater_id),
  constraint profile_ratings_no_self check (profile_id <> rater_id)
);

alter table public.profile_ratings enable row level security;
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.profile_ratings to anon, authenticated, service_role;
drop policy if exists "profile_ratings_select_related" on public.profile_ratings;
create policy "profile_ratings_select_related"
  on public.profile_ratings for select using (auth.uid() = profile_id or auth.uid() = rater_id);
drop policy if exists "profile_ratings_insert_own" on public.profile_ratings;
create policy "profile_ratings_insert_own"
  on public.profile_ratings for insert
  with check (auth.uid() = rater_id and profile_id <> auth.uid());
drop policy if exists "profile_ratings_update_own" on public.profile_ratings;
create policy "profile_ratings_update_own"
  on public.profile_ratings for update
  using (auth.uid() = rater_id and profile_id <> auth.uid())
  with check (auth.uid() = rater_id and profile_id <> auth.uid());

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
  set rating = coalesce((select round(avg(rating)::numeric, 2) from public.profile_ratings where profile_id = v_profile_id), 5.00),
      updated_at = now()
  where id = v_profile_id;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists trg_refresh_profile_rating on public.profile_ratings;
create trigger trg_refresh_profile_rating
  after insert or update or delete on public.profile_ratings
  for each row execute function public.refresh_profile_rating();
