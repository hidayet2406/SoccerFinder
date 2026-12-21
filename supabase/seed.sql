-- =====================================================================
-- SoccerFinder — Seed Data (Baku Pitches & Matches matching the HTML)
-- Supabase SQL Editor-də migration-lardan sonra bir dəfə işə salın.
-- =====================================================================

-- 1. PITCHES (5 arenas from HTML + 1 extra)
insert into public.pitches (id, name, district, address, turf, lighting, price_per_hour, rating, open_hour, close_hour, slots_tonight, amenities)
values
  ('22222222-2222-4222-8222-222222222201', 'Gənclik Arena', 'Nərimanov', 'Fətəli xan Xoyski pr. 85', '4G FIFA Pro', 'LED 1200 Lux', 95, 4.9, 9, 24, 2, array['Qapalı 4G', 'Duş', 'Parking']),
  ('22222222-2222-4222-8222-222222222202', 'Ağ Şəhər Turf Club', 'Xətai', 'Xəqani Rüstəmov küç. 14', '5G Premium', 'LED Pro 1500 Lux', 120, 5.0, 8, 24, 1, array['5G Premium', 'LED Pro', 'Parking']),
  ('22222222-2222-4222-8222-222222222203', 'Nərimanov Dome', 'Nərimanov', 'Təbriz küç. 42', 'Qapalı 4G', 'Qapalı LED', 110, 4.8, 9, 23, 3, array['Qapalı Dome', 'Duş']),
  ('22222222-2222-4222-8222-222222222204', 'Bayıl Seaside Arena', 'Səbail', 'Neftçilər pr. 112', '4G Panorama', 'LED 1200 Lux', 100, 4.9, 10, 24, 1, array['Dənizkənarı', 'Duş', 'Parking']),
  ('22222222-2222-4222-8222-222222222205', 'Yasamal Pro Pitch', 'Yasamal', 'Şərifzadə küç. 190', '4G Süni Ot', 'LED 1000 Lux', 85, 4.7, 9, 24, 2, array['Açıq 4G', 'LED 1000L']),
  ('22222222-2222-4222-8222-222222222206', 'Elmlər Mini-Stadium', 'Yasamal', 'Hüseyn Cavid pr. 55', 'Qapalı 4G', 'LED 1100 Lux', 90, 4.8, 9, 23, 2, array['Qapalı 4G', 'Parking'])
on conflict (name) do nothing;

-- 2. MATCHES (Exact 6 matches from the original HTML)
insert into public.matches (
  id, pitch_id, venue, district, match_date, start_time, day_label, format,
  needed_role, needed_roles, needed_role_counts, needed_count, max_players, filled_players, price_per_player,
  is_urgent, status, amenities, organizer_name, organizer_rating
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'Gənclik Arena', 'Nərimanov', current_date, '21:00', 'today', '6v6',
    'gk', array['gk'], '{"gk":1}'::jsonb, 1, 12, 11, 12, true, 'open',
    array['Qapalı 4G', 'Duş', 'Parking'], 'Rəşad Ə.', '4.9 ★'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222202',
    'Ağ Şəhər Turf Club', 'Xətai', current_date, '22:00', 'today', '7v7',
    'player', array['player'], '{"player":2}'::jsonb, 2, 14, 12, 14, true, 'open',
    array['5G Premium', 'LED Pro', 'Parking'], 'Tural M.', '5.0 ★'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    '22222222-2222-4222-8222-222222222203',
    'Nərimanov Dome', 'Nərimanov', current_date, '20:30', 'today', '5v5',
    'def', array['def'], '{"def":1}'::jsonb, 1, 10, 9, 10, true, 'open',
    array['Qapalı Dome', 'Duş'], 'Kamran H.', '4.8 ★'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    '22222222-2222-4222-8222-222222222205',
    'Yasamal Pro Pitch', 'Yasamal', current_date, '23:00', 'today', '6v6',
    'fwd', array['fwd'], '{"fwd":2}'::jsonb, 2, 12, 10, 11, false, 'open',
    array['Açıq 4G', 'LED 1000L'], 'Orxan S.', '4.7 ★'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    '22222222-2222-4222-8222-222222222204',
    'Bayıl Seaside Arena', 'Səbail', current_date + 1, '19:30', 'tomorrow', '7v7',
    'gk', array['gk'], '{"gk":1}'::jsonb, 1, 14, 13, 13, false, 'open',
    array['Dənizkənarı', 'Duş', 'Parking'], 'Fərid Q.', '4.9 ★'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    '22222222-2222-4222-8222-222222222206',
    'Elmlər Mini-Stadium', 'Yasamal', current_date + 1, '20:00', 'tomorrow', '5v5',
    'player', array['player'], '{"player":1}'::jsonb, 1, 10, 9, 9, false, 'open',
    array['Qapalı 4G', 'Parking'], 'Nicat B.', '4.8 ★'
  )
on conflict (id) do nothing;
