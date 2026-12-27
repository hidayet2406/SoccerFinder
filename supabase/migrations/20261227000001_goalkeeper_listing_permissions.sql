-- Ensure app roles have table privileges; RLS policies still limit writes to the owner.
grant select on table public.goalkeeper_listings to anon, authenticated;
grant insert, update, delete on table public.goalkeeper_listings to authenticated;
