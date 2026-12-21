-- =====================================================================
-- SoccerFinder — Row Level Security (RLS), Triggers & Realtime
-- Migration 00002
-- =====================================================================

-- Enable RLS on ALL tables
alter table public.profiles enable row level security;
alter table public.pitches enable row level security;
alter table public.matches enable row level security;
alter table public.match_requests enable row level security;
alter table public.reservations enable row level security;
alter table public.goalkeeper_listings enable row level security;
alter table public.goalkeeper_bookings enable row level security;
alter table public.notifications enable row level security;

-- ---------------------------------------------------------------------
-- 1. PROFILES POLICIES
-- ---------------------------------------------------------------------
drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_public"
  on public.profiles for select
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------
-- 2. PITCHES POLICIES (Hamıya oxunaqlı)
-- ---------------------------------------------------------------------
drop policy if exists "pitches_select_all" on public.pitches;
create policy "pitches_select_all"
  on public.pitches for select
  using (true);

-- ---------------------------------------------------------------------
-- 3. MATCHES POLICIES (Hamıya oxunaqlı, yalnız sahibi redaktə/silə bilər)
-- ---------------------------------------------------------------------
drop policy if exists "matches_select_all" on public.matches;
create policy "matches_select_all"
  on public.matches for select
  using (true);

drop policy if exists "matches_insert_auth" on public.matches;
create policy "matches_insert_auth"
  on public.matches for insert
  with check (auth.uid() is not null and auth.uid() = organizer_id);

drop policy if exists "matches_update_owner" on public.matches;
create policy "matches_update_owner"
  on public.matches for update
  using (auth.uid() = organizer_id)
  with check (auth.uid() = organizer_id);

drop policy if exists "matches_delete_owner" on public.matches;
create policy "matches_delete_owner"
  on public.matches for delete
  using (auth.uid() = organizer_id);

-- ---------------------------------------------------------------------
-- 4. MATCH_REQUESTS POLICIES
--    Öz oyununa özünün sorğu göndərməsi bloklanır!
-- ---------------------------------------------------------------------
drop policy if exists "match_requests_select_involved" on public.match_requests;
create policy "match_requests_select_involved"
  on public.match_requests for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.matches m
      where m.id = match_requests.match_id
        and m.organizer_id = auth.uid()
    )
  );

drop policy if exists "match_requests_insert_auth_not_owner" on public.match_requests;
create policy "match_requests_insert_auth_not_owner"
  on public.match_requests for insert
  with check (
    auth.uid() = user_id
    and not exists (
      select 1 from public.matches m
      where m.id = match_id
        and m.organizer_id = auth.uid()
    )
  );

drop policy if exists "match_requests_update_organizer" on public.match_requests;
create policy "match_requests_update_organizer"
  on public.match_requests for update
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_requests.match_id
        and m.organizer_id = auth.uid()
    )
  );

drop policy if exists "match_requests_delete_own" on public.match_requests;
create policy "match_requests_delete_own"
  on public.match_requests for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- 5. RESERVATIONS POLICIES
--    Slot boş/dolu yoxlanışı üçün təsdiqlənmiş rezervasiyaların siyahısı oxunaqlıdır
--    (və ya yalnız sahibi dəyişə/ləğv edə bilər)
-- ---------------------------------------------------------------------
drop policy if exists "reservations_select_all" on public.reservations;
create policy "reservations_select_all"
  on public.reservations for select
  using (true);

drop policy if exists "reservations_insert_own" on public.reservations;
create policy "reservations_insert_own"
  on public.reservations for insert
  with check (auth.uid() = user_id);

drop policy if exists "reservations_update_own" on public.reservations;
create policy "reservations_update_own"
  on public.reservations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "reservations_delete_own" on public.reservations;
create policy "reservations_delete_own"
  on public.reservations for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- 6. GOALKEEPER_LISTINGS POLICIES
-- ---------------------------------------------------------------------
drop policy if exists "gk_listings_select_all" on public.goalkeeper_listings;
create policy "gk_listings_select_all"
  on public.goalkeeper_listings for select
  using (is_active = true or auth.uid() = user_id);

drop policy if exists "gk_listings_insert_own" on public.goalkeeper_listings;
create policy "gk_listings_insert_own"
  on public.goalkeeper_listings for insert
  with check (auth.uid() = user_id);

drop policy if exists "gk_listings_update_own" on public.goalkeeper_listings;
create policy "gk_listings_update_own"
  on public.goalkeeper_listings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "gk_listings_delete_own" on public.goalkeeper_listings;
create policy "gk_listings_delete_own"
  on public.goalkeeper_listings for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- 7. GOALKEEPER_BOOKINGS POLICIES
-- ---------------------------------------------------------------------
drop policy if exists "gk_bookings_select_involved" on public.goalkeeper_bookings;
create policy "gk_bookings_select_involved"
  on public.goalkeeper_bookings for select
  using (
    auth.uid() = booked_by
    or exists (
      select 1 from public.goalkeeper_listings gl
      where gl.id = goalkeeper_bookings.listing_id
        and gl.user_id = auth.uid()
    )
  );

drop policy if exists "gk_bookings_insert_not_self" on public.goalkeeper_bookings;
create policy "gk_bookings_insert_not_self"
  on public.goalkeeper_bookings for insert
  with check (
    auth.uid() = booked_by
    and not exists (
      select 1 from public.goalkeeper_listings gl
      where gl.id = listing_id
        and gl.user_id = auth.uid()
    )
  );

drop policy if exists "gk_bookings_update_involved" on public.goalkeeper_bookings;
create policy "gk_bookings_update_involved"
  on public.goalkeeper_bookings for update
  using (
    auth.uid() = booked_by
    or exists (
      select 1 from public.goalkeeper_listings gl
      where gl.id = goalkeeper_bookings.listing_id
        and gl.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------
-- 8. NOTIFICATIONS POLICIES (Yalnız öz bildirişlərini görür və oxunmuş edir)
-- ---------------------------------------------------------------------
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete
  using (auth.uid() = user_id);

-- =====================================================================
-- TRIGGERS & AUTOMATION FUNCTIONS
-- =====================================================================

-- A) Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- B) Prevent joining your own match (DB-level guard)
create or replace function public.prevent_self_match_request()
returns trigger
language plpgsql
as $$
declare
  v_organizer uuid;
begin
  select organizer_id into v_organizer from public.matches where id = new.match_id;
  if v_organizer is not null and v_organizer = new.user_id then
    raise exception 'Öz yaratdığınız oyuna qoşulma sorğusu göndərə bilməzsiniz.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_self_match_request on public.match_requests;
create trigger trg_prevent_self_match_request
  before insert on public.match_requests
  for each row execute function public.prevent_self_match_request();

-- C) Notify organizer on new match request
create or replace function public.notify_on_match_request_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.matches%rowtype;
begin
  select * into v_match from public.matches where id = new.match_id;
  if v_match.organizer_id is not null then
    insert into public.notifications (user_id, type, title, message, link)
    values (
      v_match.organizer_id,
      'match_request',
      'Yeni qoşulma sorğusu',
      new.player_name || ' "' || v_match.venue || '" (' || v_match.start_time || ') oyununa qoşulmaq istəyir.',
      '/profile'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_match_request_insert on public.match_requests;
create trigger trg_notify_match_request_insert
  after insert on public.match_requests
  for each row execute function public.notify_on_match_request_insert();

-- D) When organizer accepts/rejects a match request, update filled_players & notify player
create or replace function public.handle_match_request_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.matches%rowtype;
begin
  if old.status = new.status then
    return new;
  end if;

  select * into v_match from public.matches where id = new.match_id;

  if old.status <> 'accepted' and new.status = 'accepted' then
    update public.matches
      set filled_players = least(max_players, filled_players + 1),
          status = case when filled_players + 1 >= max_players then 'full' else 'open' end
      where id = new.match_id;

    insert into public.notifications (user_id, type, title, message, link)
    values (
      new.user_id,
      'request_accepted',
      'Sorğunuz qəbul edildi!',
      '"' || v_match.venue || '" (' || v_match.start_time || ') oyununda yeriniz təsdiqləndi.',
      '/profile'
    );
  elsif new.status = 'rejected' then
    insert into public.notifications (user_id, type, title, message, link)
    values (
      new.user_id,
      'request_rejected',
      'Sorğu rədd edildi',
      '"' || v_match.venue || '" (' || v_match.start_time || ') oyunu üçün sorğunuz qəbul edilmədi.',
      '/profile'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_handle_match_request_status on public.match_requests;
create trigger trg_handle_match_request_status
  after update of status on public.match_requests
  for each row execute function public.handle_match_request_status_change();

-- E) Notify user when reservation is created
create or replace function public.notify_on_reservation_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pitch_name text;
begin
  select name into v_pitch_name from public.pitches where id = new.pitch_id;
  insert into public.notifications (user_id, type, title, message, link)
  values (
    new.user_id,
    'reservation_confirmed',
    'Rezervasiya təsdiqləndi',
    coalesce(v_pitch_name, 'Meydança') || ' — ' || new.reservation_date::text || ' saat ' || lpad(new.start_hour::text, 2, '0') || ':00 (' || new.player_count || ' oyunçu). Ödəniş yerində edilir.',
    '/profile'
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_reservation_insert on public.reservations;
create trigger trg_notify_reservation_insert
  after insert on public.reservations
  for each row execute function public.notify_on_reservation_insert();

-- F) Notify goalkeeper when booked
create or replace function public.notify_on_gk_booking_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gk public.goalkeeper_listings%rowtype;
begin
  select * into v_gk from public.goalkeeper_listings where id = new.listing_id;
  if v_gk.user_id is not null then
    insert into public.notifications (user_id, type, title, message, link)
    values (
      v_gk.user_id,
      'gk_booking',
      'Yeni qapıçı sifarişi',
      new.pitch_name || ' — ' || new.match_date::text || ' saat ' || new.start_time || ' üçün sifariş aldınız.',
      '/profile'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_gk_booking_insert on public.goalkeeper_bookings;
create trigger trg_notify_gk_booking_insert
  after insert on public.goalkeeper_bookings
  for each row execute function public.notify_on_gk_booking_insert();

-- =====================================================================
-- REALTIME PUBLICATION
-- =====================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'matches'
  ) then
    alter publication supabase_realtime add table public.matches;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reservations'
  ) then
    alter publication supabase_realtime add table public.reservations;
  end if;
exception when undefined_object then
  null;
end $$;
