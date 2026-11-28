-- MUNISON schema. All writes and every private read go through SECURITY DEFINER functions;
-- tables only expose what RLS allows (published news/missions, a user's own rows).
create extension if not exists pgcrypto with schema extensions;

create table public.sound_profiles (
  id text primary key,
  name text not null,
  style text not null,
  bpm int not null check (bpm between 40 and 200),
  config jsonb not null default '{}'
);

create table public.districts (
  code text primary key check (code ~ '^[0-9]{2}$'),
  name text not null,
  center_lat double precision not null,
  center_lng double precision not null,
  profile_id text references public.sound_profiles(id)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  district_code text references public.districts(code),
  locale text not null default 'en',
  notification_opt_in boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.news (
  id text primary key,
  canonical_url text not null unique,
  publisher text not null,
  title text not null,
  summary text not null,
  evidence text not null,
  published_at date,
  fetched_at timestamptz not null default now(),
  district_code text references public.districts(code),
  place_hint text,
  category text not null check (category in ('kindness','gratitude','discovery','community','environment','creativity','self-care')),
  source text not null check (source in ('verified_cache','radar')),
  ai_summary boolean not null default true,
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  content_hash text not null,
  rejection_reason text
);
create index news_status_idx on public.news (status, published_at desc);
create unique index news_content_hash_idx on public.news (content_hash);

create table public.missions (
  id text primary key,
  news_id text references public.news(id) on delete set null,
  title text not null,
  description text not null,
  steps jsonb not null check (jsonb_typeof(steps) = 'array'),
  estimated_minutes int not null check (estimated_minutes between 1 and 180),
  accessibility_notes text,
  category text not null,
  ai_generated boolean not null default false,
  status text not null default 'pending' check (status in ('pending','published','rejected'))
);

create table public.sparks (
  id uuid primary key,
  author_id uuid references auth.users(id) on delete set null,
  parent_id uuid references public.sparks(id) on delete set null,
  mission_id text references public.missions(id) on delete set null,
  kind text not null check (kind in ('helped','smiled','moment','gratitude','place','mission','other','message')),
  category text not null check (category in ('kindness','gratitude','discovery','community','environment','creativity','self-care')),
  text text not null check (char_length(text) <= 280),
  emotion text check (emotion in ('joyful','calm','grateful','hopeful','playful')),
  visibility text not null check (visibility in ('public','private')),
  district_code text references public.districts(code),
  landmark_id text,
  public_lat double precision check (public_lat between 47.9 and 48.4),
  public_lng double precision check (public_lng between 11.2 and 11.9),
  dna jsonb not null,
  moderation_status text not null default 'approved' check (moderation_status in ('approved','pending','rejected')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (parent_id is null or parent_id <> id),
  check (visibility = 'public' or (public_lat is null and public_lng is null))
);
create index sparks_public_idx on public.sparks (created_at desc) where visibility = 'public' and moderation_status = 'approved' and deleted_at is null;
create index sparks_parent_idx on public.sparks (parent_id);
create index sparks_author_idx on public.sparks (author_id, created_at desc);
create index sparks_district_idx on public.sparks (district_code);

-- Parent links are immutable once written.
create function public.sparks_parent_immutable() returns trigger language plpgsql as $$
begin
  if new.parent_id is distinct from old.parent_id and old.parent_id is not null and new.parent_id is not null then
    raise exception 'parent_id is immutable';
  end if;
  return new;
end $$;
create trigger sparks_parent_immutable before update on public.sparks for each row execute function public.sparks_parent_immutable();

create table public.mission_completions (
  id uuid primary key default gen_random_uuid(),
  mission_id text not null references public.missions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  completed_at timestamptz not null default now(),
  spark_id uuid references public.sparks(id) on delete set null,
  unique (user_id, mission_id)
);

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  spark_id uuid not null references public.sparks(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  recipient_id uuid references auth.users(id) on delete set null,
  channel text not null check (channel in ('random','qr')),
  status text not null default 'queued' check (status in ('queued','claimed','revoked','expired')),
  token_hash text unique,
  expires_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  read_at timestamptz,
  check (channel <> 'qr' or token_hash is not null),
  check (recipient_id is null or recipient_id is distinct from sender_id)
);
create index gifts_queue_idx on public.gifts (is_demo, created_at) where channel = 'random' and status = 'queued';
create index gifts_recipient_idx on public.gifts (recipient_id, claimed_at desc);
create index gifts_sender_idx on public.gifts (sender_id, created_at desc);

create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('smile','thanks','inspired')),
  text text check (char_length(text) <= 280),
  created_at timestamptz not null default now(),
  unique (gift_id, author_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  target_type text not null check (target_type in ('spark','gift','news')),
  target_id text not null,
  reason text not null check (char_length(reason) <= 300),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

-- Content-free change feed for realtime: clients refetch through the RPCs when a row arrives.
create table public.city_events (
  id bigint generated always as identity primary key,
  kind text not null,
  created_at timestamptz not null default now()
);
create table public.user_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index user_events_user_idx on public.user_events (user_id, id desc);

-- RLS -----------------------------------------------------------------------
alter table public.sound_profiles enable row level security;
alter table public.districts enable row level security;
alter table public.profiles enable row level security;
alter table public.news enable row level security;
alter table public.missions enable row level security;
alter table public.sparks enable row level security;
alter table public.mission_completions enable row level security;
alter table public.gifts enable row level security;
alter table public.reactions enable row level security;
alter table public.reports enable row level security;
alter table public.city_events enable row level security;
alter table public.user_events enable row level security;

create policy "read sound profiles" on public.sound_profiles for select using (true);
create policy "read districts" on public.districts for select using (true);
create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "read published news" on public.news for select using (status = 'published');
create policy "read published missions" on public.missions for select using (status = 'published');
-- Others' public Sparks are read through list_public_sparks(), which leaves out author_id.
create policy "read own sparks" on public.sparks for select using (author_id = auth.uid());
create policy "read own completions" on public.mission_completions for select using (user_id = auth.uid());
create policy "read city events" on public.city_events for select using (true);
create policy "read own user events" on public.user_events for select using (user_id = auth.uid());
-- gifts, reactions, reports: no policies, so only the functions below can touch them.

revoke all on all tables in schema public from anon, authenticated;
grant select on public.sound_profiles, public.districts, public.news, public.missions, public.city_events to anon, authenticated;
grant select on public.sparks, public.mission_completions, public.user_events to authenticated;
grant select, insert, update on public.profiles to authenticated;

-- Helpers -------------------------------------------------------------------
create function public._require_uid() returns uuid language plpgsql stable as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  return uid;
end $$;

-- Mirrors src/lib/moderation.ts. Returns the cleaned text or raises with a friendly message.
create function public._moderate(p_text text) returns text language plpgsql immutable as $$
declare t text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
begin
  if char_length(t) < 3 then raise exception 'MODERATION: Please write a few more words.'; end if;
  if char_length(t) > 280 then raise exception 'MODERATION: Please keep it under 280 characters.'; end if;
  if t ~* '(https?://|www\.|\m[a-z0-9-]+\.(com|de|net|org|io|me|ly|app|info)\M)' then raise exception 'MODERATION: Links are not allowed, to keep MUNISON spam-free.'; end if;
  if t ~* '[^\s@]+@[^\s@]+\.[^\s@]+' or t ~ '\+?\d[\d\s\-/()]{7,}\d' or t ~* '(^|\s)@[a-z0-9_.]{3,}' then
    raise exception 'MODERATION: Please leave out contact details like emails, phone numbers or handles.';
  end if;
  if lower(t) ~ '\m(idiot|stupid|hate you|kill|nazi|fuck|shit|bitch|slut|whore|arschloch|hurensohn|fotze|wichser|schlampe|kys|nude|sex|bitcoin|crypto|investment|paypal|onlyfans|telegram|whatsapp)\M' then
    raise exception 'MODERATION: This message may not feel kind to everyone. Could you rephrase it?';
  end if;
  if t ~ '(.)\1{7,}' or t ~ '[A-ZÄÖÜ]{12,}' then raise exception 'MODERATION: That looks a bit like spam. Could you rephrase it?'; end if;
  return t;
end $$;

create function public._rate_limit(uid uuid) returns void language plpgsql as $$
begin
  if (select count(*) from public.sparks where author_id = uid and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'RATE_LIMITED: You have shared a lot this hour. Take a breather and come back soon.';
  end if;
end $$;

create function public._spark_json(s public.sparks, uid uuid) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', s.id, 'parentId', s.parent_id, 'missionId', s.mission_id, 'kind', s.kind, 'category', s.category,
    'text', s.text, 'emotion', s.emotion, 'districtCode', s.district_code, 'landmarkId', s.landmark_id,
    'lat', s.public_lat, 'lng', s.public_lng, 'dna', s.dna, 'createdAt', s.created_at,
    'isDemo', s.is_demo, 'isMine', s.author_id is not distinct from uid and uid is not null)
$$;

create function public._insert_spark(uid uuid, p jsonb, p_visibility text) returns public.sparks language plpgsql as $$
declare
  v_text text := public._moderate(p->>'text');
  v_parent uuid := nullif(p->>'parentId', '')::uuid;
  v_id uuid := (p->>'id')::uuid;
  v_row public.sparks;
begin
  select * into v_row from public.sparks where id = v_id;
  if found then
    if v_row.author_id is distinct from uid then raise exception 'INVALID: id already used'; end if;
    return v_row; -- idempotent retry
  end if;
  perform public._rate_limit(uid);
  if v_parent is not null and not exists (
    select 1 from public.sparks ps where ps.id = v_parent and ps.deleted_at is null and (
      (ps.visibility = 'public' and ps.moderation_status = 'approved') or ps.author_id = uid
      or exists (select 1 from public.gifts g where g.spark_id = ps.id and g.recipient_id = uid))
  ) then
    raise exception 'INVALID: The Spark that inspired this one is no longer available.';
  end if;
  insert into public.sparks (id, author_id, parent_id, mission_id, kind, category, text, emotion, visibility, district_code, landmark_id, public_lat, public_lng, dna)
  values (
    v_id, uid, v_parent, nullif(p->>'missionId', ''), p->>'kind', p->>'category', v_text, nullif(p->>'emotion', ''), p_visibility,
    nullif(p->>'districtCode', ''), nullif(p->>'landmarkId', ''),
    case when p_visibility = 'public' then round((p->>'lat')::numeric, 3)::double precision end,
    case when p_visibility = 'public' then round((p->>'lng')::numeric, 3)::double precision end,
    p->'dna')
  returning * into v_row;
  if p_visibility = 'public' then insert into public.city_events (kind) values ('spark'); end if;
  if v_parent is not null then
    insert into public.user_events (user_id, kind) select author_id, 'descendant' from public.sparks where id = v_parent and author_id is not null and author_id <> uid;
  end if;
  return v_row;
end $$;

create function public._expire_gifts() returns void language sql as $$
  update public.gifts set status = 'expired' where status = 'queued' and expires_at is not null and expires_at < now();
$$;

-- Public API ------------------------------------------------------------------
create function public.list_public_sparks(p_limit int default 500) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public._spark_json(s, auth.uid()) order by s.created_at desc), '[]'::jsonb)
  from (select * from public.sparks where visibility = 'public' and moderation_status = 'approved' and deleted_at is null order by created_at desc limit least(p_limit, 1000)) s
$$;

create function public.get_spark(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select public._spark_json(s, auth.uid()) from public.sparks s
  where s.id = p_id and s.deleted_at is null and ((s.visibility = 'public' and s.moderation_status = 'approved') or s.author_id = auth.uid()
    or exists (select 1 from public.gifts g where g.spark_id = s.id and g.recipient_id = auth.uid()))
$$;

create function public.create_spark(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid(); v_row public.sparks;
begin
  v_row := public._insert_spark(uid, p, case when p->>'visibility' = 'private' then 'private' else 'public' end);
  if v_row.mission_id is not null then
    insert into public.mission_completions (mission_id, user_id, spark_id) values (v_row.mission_id, uid, v_row.id)
    on conflict (user_id, mission_id) do update set spark_id = coalesce(public.mission_completions.spark_id, excluded.spark_id);
  end if;
  return public._spark_json(v_row, uid);
end $$;

create function public.complete_mission(p_mission_id text) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid(); n int;
begin
  if not exists (select 1 from public.missions where id = p_mission_id and status = 'published') then raise exception 'NOT_FOUND: Mission not found.'; end if;
  insert into public.mission_completions (mission_id, user_id) values (p_mission_id, uid) on conflict do nothing;
  get diagnostics n = row_count;
  return jsonb_build_object('alreadyCompleted', n = 0);
end $$;

create function public.send_random_gift(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid(); v_row public.sparks; v_gift uuid;
begin
  v_row := public._insert_spark(uid, p, 'private');
  select id into v_gift from public.gifts where spark_id = v_row.id and channel = 'random';
  if v_gift is null then
    insert into public.gifts (spark_id, sender_id, channel) values (v_row.id, uid, 'random') returning id into v_gift;
  end if;
  return jsonb_build_object('giftId', v_gift);
end $$;

create function public._inbox_json(g public.gifts, uid uuid) returns jsonb language sql stable as $$
  select jsonb_build_object('giftId', g.id, 'channel', g.channel, 'text', s.text, 'dna', s.dna, 'sparkId', s.id,
    'claimedAt', g.claimed_at, 'readAt', g.read_at, 'isDemo', g.is_demo,
    'myReaction', (select jsonb_build_object('type', r.reaction_type, 'text', r.text) from public.reactions r where r.gift_id = g.id and r.author_id = uid))
  from public.sparks s where s.id = g.spark_id
$$;

-- Atomic claim: SKIP LOCKED means two concurrent claimers can never get the same gift.
create function public.claim_random_gift() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid(); g public.gifts;
begin
  if (select count(*) from public.gifts where recipient_id = uid and channel = 'random' and claimed_at > now() - interval '1 day') >= 10 then
    return null;
  end if;
  select * into g from public.gifts
  where channel = 'random' and status = 'queued' and sender_id is distinct from uid
  order by is_demo, created_at
  for update skip locked limit 1;
  if not found then return null; end if;
  update public.gifts set status = 'claimed', recipient_id = uid, claimed_at = now() where id = g.id returning * into g;
  if g.sender_id is not null then insert into public.user_events (user_id, kind) values (g.sender_id, 'gift_claimed'); end if;
  return public._inbox_json(g, uid);
end $$;

create function public.create_qr_gift(p_spark jsonb default null, p_spark_id uuid default null) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := public._require_uid(); v_spark uuid; v_token text; v_gift uuid; v_exp timestamptz := now() + interval '7 days';
begin
  if p_spark is not null then
    v_spark := (public._insert_spark(uid, p_spark, case when p_spark->>'visibility' = 'public' then 'public' else 'private' end)).id;
  else
    select id into v_spark from public.sparks where id = p_spark_id and author_id = uid and deleted_at is null;
    if v_spark is null then raise exception 'FORBIDDEN: You can only pass on your own Sparks.'; end if;
  end if;
  v_token := rtrim(translate(encode(gen_random_bytes(24), 'base64'), '+/', '-_'), '=');
  insert into public.gifts (spark_id, sender_id, channel, token_hash, expires_at)
  values (v_spark, uid, 'qr', encode(digest(v_token, 'sha256'), 'hex'), v_exp) returning id into v_gift;
  return jsonb_build_object('token', v_token, 'giftId', v_gift, 'expiresAt', v_exp);
end $$;

create function public._qr_view(g public.gifts, uid uuid) returns jsonb language sql stable as $$
  select case
    when g.id is null then jsonb_build_object('state', 'invalid')
    when g.sender_id = uid then jsonb_build_object('state', 'own_gift', 'text', s.text, 'dna', s.dna)
    when g.status = 'claimed' and g.recipient_id = uid then jsonb_build_object('state', 'claimed_by_you', 'giftId', g.id, 'sparkId', s.id, 'text', s.text, 'dna', s.dna)
    when g.status = 'claimed' then jsonb_build_object('state', 'already_claimed')
    when g.status = 'revoked' then jsonb_build_object('state', 'revoked')
    when g.status = 'expired' or g.expires_at < now() then jsonb_build_object('state', 'expired')
    else jsonb_build_object('state', 'valid', 'text', s.text, 'dna', s.dna, 'expiresAt', g.expires_at)
  end
  from (select 1) one left join public.sparks s on s.id = g.spark_id
$$;

create function public.view_qr_gift(p_token text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare g public.gifts;
begin
  perform public._expire_gifts();
  select * into g from public.gifts where token_hash = encode(digest(p_token, 'sha256'), 'hex');
  return public._qr_view(g, auth.uid());
end $$;

create function public.claim_qr_gift(p_token text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := public._require_uid(); g public.gifts;
begin
  select * into g from public.gifts where token_hash = encode(digest(p_token, 'sha256'), 'hex') for update;
  if found and g.status = 'queued' and g.expires_at >= now() and g.sender_id is distinct from uid then
    update public.gifts set status = 'claimed', recipient_id = uid, claimed_at = now() where id = g.id returning * into g;
    if g.sender_id is not null then insert into public.user_events (user_id, kind) values (g.sender_id, 'gift_claimed'); end if;
  elsif found and g.status = 'queued' and g.expires_at < now() then
    update public.gifts set status = 'expired' where id = g.id returning * into g;
  end if;
  return public._qr_view(g, uid);
end $$;

create function public.revoke_gift(p_gift_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid();
begin
  update public.gifts set status = 'revoked' where id = p_gift_id and sender_id = uid and status = 'queued';
  if not found and not exists (select 1 from public.gifts where id = p_gift_id and sender_id = uid) then raise exception 'NOT_FOUND: Gift not found.'; end if;
end $$;

create function public.my_inbox() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public._inbox_json(g, auth.uid()) order by g.claimed_at desc), '[]'::jsonb)
  from public.gifts g where g.recipient_id = auth.uid() and g.status = 'claimed'
$$;

create function public.mark_gift_read(p_gift_id uuid) returns void language sql security definer set search_path = public as $$
  update public.gifts set read_at = now() where id = p_gift_id and recipient_id = auth.uid() and read_at is null
$$;

create function public.react_to_gift(p_gift_id uuid, p_type text, p_text text default null) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid(); v_sender uuid; v_text text;
begin
  select sender_id into v_sender from public.gifts where id = p_gift_id and recipient_id = uid;
  if not found then raise exception 'FORBIDDEN: You can only react to gifts you received.'; end if;
  if p_type is null then
    delete from public.reactions where gift_id = p_gift_id and author_id = uid;
    return;
  end if;
  v_text := case when nullif(btrim(coalesce(p_text, '')), '') is null then null else public._moderate(p_text) end;
  insert into public.reactions (gift_id, author_id, reaction_type, text) values (p_gift_id, uid, p_type, v_text)
  on conflict (gift_id, author_id) do update set reaction_type = excluded.reaction_type, text = excluded.text, created_at = now();
  if v_sender is not null then insert into public.user_events (user_id, kind) values (v_sender, 'reaction'); end if;
end $$;

create function public.my_ripple() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := public._require_uid();
begin
  return jsonb_build_object(
    'sparks', coalesce((select jsonb_agg(public._spark_json(s, uid) order by s.created_at desc) from public.sparks s where s.author_id = uid and s.deleted_at is null), '[]'::jsonb),
    'descendants', coalesce((
      with recursive tree as (
        select s.id, s.parent_id, s.author_id, s.visibility, s.moderation_status, s.deleted_at, s.created_at, s.district_code, s.landmark_id, s.dna, s.text, s.is_demo, 0 as depth
        from public.sparks s where s.parent_id in (select id from public.sparks where author_id = uid)
        union
        select c.id, c.parent_id, c.author_id, c.visibility, c.moderation_status, c.deleted_at, c.created_at, c.district_code, c.landmark_id, c.dna, c.text, c.is_demo, t.depth + 1
        from public.sparks c join tree t on c.parent_id = t.id where t.depth < 20
      )
      select jsonb_agg(jsonb_build_object('id', id, 'parentId', parent_id, 'createdAt', created_at, 'districtCode', district_code, 'landmarkId', landmark_id,
        'generation', (dna->>'generation')::int, 'text', text, 'isDemo', is_demo) order by created_at)
      from (select distinct on (id) * from tree) t
      where author_id is distinct from uid and visibility = 'public' and moderation_status = 'approved' and deleted_at is null), '[]'::jsonb),
    'sentGifts', coalesce((
      select jsonb_agg(jsonb_build_object('giftId', g.id, 'channel', g.channel, 'text', s.text,
        'status', case when g.status = 'queued' and g.expires_at < now() then 'expired' else g.status end,
        'createdAt', g.created_at, 'claimedAt', g.claimed_at, 'expiresAt', g.expires_at,
        'reaction', (select jsonb_build_object('type', r.reaction_type, 'text', r.text) from public.reactions r where r.gift_id = g.id limit 1)) order by g.created_at desc)
      from public.gifts g join public.sparks s on s.id = g.spark_id where g.sender_id = uid), '[]'::jsonb),
    'acceptedGifts', (select count(*) from public.gifts where sender_id = uid and status = 'claimed'),
    'receivedGifts', (select count(*) from public.gifts where recipient_id = uid),
    'districts', coalesce((select jsonb_agg(distinct district_code) from public.sparks where author_id = uid and visibility = 'public' and district_code is not null and deleted_at is null), '[]'::jsonb),
    'smileBacks', (select count(*) from public.reactions r join public.gifts g on g.id = r.gift_id where g.sender_id = uid),
    'missionsCompleted', (select count(*) from public.mission_completions where user_id = uid)
  );
end $$;

create function public.report_content(p_target_type text, p_target_id text, p_reason text) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid();
begin
  insert into public.reports (reporter_id, target_type, target_id, reason) values (uid, p_target_type, p_target_id, left(coalesce(p_reason, ''), 300))
  on conflict do nothing;
  -- Three independent reports pull a public Spark back into review.
  if p_target_type = 'spark' and (select count(*) from public.reports where target_type = 'spark' and target_id = p_target_id and status = 'open') >= 3 then
    update public.sparks set moderation_status = 'pending' where id::text = p_target_id;
    insert into public.city_events (kind) values ('spark_hidden');
  end if;
end $$;

create function public.delete_my_spark(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_uid();
begin
  -- Text and location are wiped; the node stays so children keep a valid (now empty) parent.
  update public.sparks set deleted_at = now(), text = '', public_lat = null, public_lng = null where id = p_id and author_id = uid;
  if not found then raise exception 'FORBIDDEN: You can only delete your own Sparks.'; end if;
  insert into public.city_events (kind) values ('spark_deleted');
end $$;

create function public.my_completed_missions() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(mission_id), '[]'::jsonb) from public.mission_completions where user_id = auth.uid()
$$;

-- Demo reset is service-role only (called from scripts/demo-reset.mjs, never from the browser).
create function public.admin_reset_demo() returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.reactions;
  delete from public.gifts where not is_demo;
  update public.gifts set status = 'queued', recipient_id = null, claimed_at = null, read_at = null where is_demo;
  delete from public.mission_completions;
  delete from public.reports;
  delete from public.sparks where not is_demo;
  delete from public.user_events;
  insert into public.city_events (kind) values ('reset');
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.list_public_sparks(int), public.get_spark(uuid), public.view_qr_gift(text) to anon, authenticated;
grant execute on function public.create_spark(jsonb), public.complete_mission(text), public.send_random_gift(jsonb), public.claim_random_gift(),
  public.create_qr_gift(jsonb, uuid), public.claim_qr_gift(text), public.revoke_gift(uuid), public.my_inbox(), public.mark_gift_read(uuid),
  public.react_to_gift(uuid, text, text), public.my_ripple(), public.report_content(text, text, text), public.delete_my_spark(uuid),
  public.my_completed_missions() to authenticated;
grant execute on function public.admin_reset_demo() to service_role;

alter publication supabase_realtime add table public.city_events, public.user_events;
