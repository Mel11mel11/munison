-- Landkreise around Munich become selectable areas (codes like LK09184), and public Spark
-- points may now lie anywhere in Munich plus the seven surrounding Landkreise.
alter table public.districts drop constraint if exists districts_code_check;
alter table public.districts add constraint districts_code_check check (code ~ '^[0-9]{2}$' or code ~ '^LK[0-9]{5}$');

alter table public.sparks drop constraint if exists sparks_public_lat_check;
alter table public.sparks drop constraint if exists sparks_public_lng_check;
alter table public.sparks add constraint sparks_public_lat_check check (public_lat between 47.7 and 48.8);
alter table public.sparks add constraint sparks_public_lng_check check (public_lng between 10.9 and 12.4);
