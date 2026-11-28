-- News titles are shown in English; the headline as published is kept for attribution.
alter table public.news add column if not exists original_title text;
