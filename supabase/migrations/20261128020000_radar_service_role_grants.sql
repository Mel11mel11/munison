-- The Positivity Radar edge function writes with the service role, which newer
-- Supabase projects no longer grant table privileges to by default.
grant select, insert on public.news to service_role;
grant insert on public.missions to service_role;
grant select on public.districts to service_role;
