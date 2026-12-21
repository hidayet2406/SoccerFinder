-- =====================================================================
-- SoccerFinder — Initial Database Schema
-- Migration 00001: Tables, Constraints, Indexes
-- QEYD: Ödəniş sistemi və cüzdan (wallet) yoxdur. Qiymətlər yalnız məlumat üçündür.
-- =====================================================================

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- 1. PROFILES (auth.users ilə əlaqəli)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  district text default 'Nərimanov',
  position text not null default 'MID' check (position in ('FWD', 'MID', 'DEF', 'GK')),
  rating numeric(3, 2) not null default 5.00 check (rating >= 0 and rating <= 5),
  reliability_score integer not null default 100 check (reliability_score >= 0 and reliability_score <= 100),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. PITCHES (meydançalar)
create table if not exists public.pitches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  district text not null,
  address text not null default 'Bakı',
  turf text not null default '4G FIFA Pro',
  lighting text not null default 'LED 1200 Lux',
  price_per_hour integer not null check (price_per_hour > 0),
  rating numeric(2, 1) not null default 4.8 check (rating >= 0 and rating <= 5),
  open_hour integer not null default 9 check (open_hour >= 0 and open_hour <= 23),
  close_hour integer not null default 24 check (close_hour >= 1 and close_hour <= 24),
  slots_tonight integer not null default 2 check (slots_tonight >= 0),
  amenities text[] not null default '{}',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. MATCHES (açıq mini-futbol oyunları)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  pitch_id uuid references public.pitches (id) on delete set null,
  venue text not null,
  district text not null,
  match_date date not null default current_date,
  start_time text not null,
  day_label text not null default 'today' check (day_label in ('today', 'tomorrow')),
  format text not null check (format in ('5v5', '6v6', '7v7')),
  needed_role text not null default 'player' check (needed_role in ('gk', 'def', 'fwd', 'player')),
  needed_count integer not null default 1 check (needed_count >= 0),
  max_players integer not null check (max_players >= 4 and max_players <= 22),
  filled_players integer not null default 0 check (filled_players >= 0),
  price_per_player integer not null check (price_per_player >= 0),
  is_urgent boolean not null default false,
  status text not null default 'open' check (status in ('open', 'full', 'cancelled', 'completed')),
  amenities text[] not null default '{"4G Süni Ot", "LED"}',
  organizer_id uuid references public.profiles (id) on delete set null,
  organizer_name text not null default 'Kapitan',
  organizer_rating text not null default '4.9 ★',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint filled_lte_max check (filled_players <= max_players)
);

-- 4. MATCH_REQUESTS (oyuna qoşulma sorğuları)
create table if not exists public.match_requests (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  player_name text not null,
  player_phone text not null,
  role text not null default 'player' check (role in ('gk', 'def', 'fwd', 'player')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_match_user_request unique (match_id, user_id)
);

-- 5. RESERVATIONS (meydança rezervasiyaları)
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  pitch_id uuid not null references public.pitches (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reservation_date date not null,
  start_hour integer not null check (start_hour >= 0 and start_hour <= 23),
  duration_hours integer not null default 1 check (duration_hours >= 1 and duration_hours <= 3),
  player_count integer not null default 12 check (player_count >= 4 and player_count <= 22),
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- Eyni meydança + tarix + saatda ikiqat təsdiqlənmiş rezervasiyanı DB səviyyəsində blokla!
create unique index if not exists idx_reservations_no_double_booking
  on public.reservations (pitch_id, reservation_date, start_hour)
  where (status = 'confirmed');

-- 6. GOALKEEPER_LISTINGS (qapıçı bazarı)
create table if not exists public.goalkeeper_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  display_name text not null,
  district text not null,
  price_per_match integer not null default 15 check (price_per_match >= 0),
  available_times text not null default '19:00 - 23:00',
  experience text,
  phone text,
  rating numeric(2, 1) not null default 4.9 check (rating >= 0 and rating <= 5),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. GOALKEEPER_BOOKINGS (qapıçı sifarişləri)
create table if not exists public.goalkeeper_bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.goalkeeper_listings (id) on delete cascade,
  booked_by uuid not null references public.profiles (id) on delete cascade,
  match_date date not null,
  start_time text not null,
  pitch_name text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- 8. NOTIFICATIONS (bildirişlər — Supabase Realtime ilə)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Performance Indexes
create index if not exists idx_matches_status_urgent on public.matches (status, is_urgent, match_date);
create index if not exists idx_matches_format on public.matches (format);
create index if not exists idx_matches_organizer on public.matches (organizer_id);
create index if not exists idx_match_requests_match on public.match_requests (match_id);
create index if not exists idx_match_requests_user on public.match_requests (user_id);
create index if not exists idx_reservations_pitch_date on public.reservations (pitch_id, reservation_date);
create index if not exists idx_reservations_user on public.reservations (user_id);
create index if not exists idx_gk_listings_district on public.goalkeeper_listings (district, is_active);
create index if not exists idx_notifications_user_read on public.notifications (user_id, is_read, created_at desc);

-- Updated_at helper function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_matches_updated_at on public.matches;
create trigger trg_matches_updated_at before update on public.matches
  for each row execute function public.set_updated_at();

drop trigger if exists trg_match_requests_updated_at on public.match_requests;
create trigger trg_match_requests_updated_at before update on public.match_requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_gk_listings_updated_at on public.goalkeeper_listings;
create trigger trg_gk_listings_updated_at before update on public.goalkeeper_listings
  for each row execute function public.set_updated_at();
