-- Integration checks for RLS and RPCs. Run with scripts/test-sql.sh against a scratch database.
\set ON_ERROR_STOP on
\set A '''aaaaaaaa-0000-4000-8000-000000000001'''
\set B '''bbbbbbbb-0000-4000-8000-000000000002'''
\set C '''cccccccc-0000-4000-8000-000000000003'''
insert into auth.users values (:A), (:B), (:C);

create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(u, ''), false);
end $$;
create or replace function pg_temp.spark(id text, txt text, vis text, parent text default null) returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'parentId', parent, 'kind', 'helped', 'category', 'kindness', 'text', txt, 'visibility', vis,
    'districtCode', '04', 'lat', 48.16812, 'lng', 11.56971, 'dna', jsonb_build_object('motif', jsonb_build_array(0,2,3,5), 'generation', 0))
$$;

-- 1. Public spark: visible through the RPC without author_id; table select shows only own rows.
select pg_temp.as_user(:A);
set role authenticated;
select (public.create_spark(pg_temp.spark('11111111-0000-4000-8000-000000000001', 'Helped a neighbour carry groceries.', 'public'))->>'isMine')::boolean as a_is_mine \gset
\if :a_is_mine
\else
  \echo 'FAIL: create_spark isMine' \quit
\endif
reset role;
do $$ begin
  if (select public_lat from public.sparks where id = '11111111-0000-4000-8000-000000000001') <> 48.168 then raise exception 'FAIL: public point not coarsened'; end if;
end $$;

select pg_temp.as_user(:B);
set role authenticated;
do $$
declare j jsonb := public.list_public_sparks(100);
begin
  if not exists (select 1 from jsonb_array_elements(j) e where e->>'id' = '11111111-0000-4000-8000-000000000001') then raise exception 'FAIL: public spark not listed'; end if;
  if exists (select 1 from jsonb_array_elements(j) e where e ? 'authorId' or e ? 'author_id') then raise exception 'FAIL: author leaked'; end if;
  if (select count(*) from public.sparks) <> 0 then raise exception 'FAIL: B can read others sparks via table'; end if;
end $$;
-- Direct gift access must be denied.
do $$ begin
  perform 1 from public.gifts;
  raise exception 'FAIL: gifts table readable';
exception when insufficient_privilege then null;
end $$;
reset role;

-- 2. Moderation and self-parenting.
select pg_temp.as_user(:B);
set role authenticated;
do $$ begin
  perform public.create_spark(pg_temp.spark('22222222-0000-4000-8000-000000000001', 'visit www.spam.com now', 'public'));
  raise exception 'FAIL: link accepted';
exception when others then if sqlerrm not like 'MODERATION:%' then raise; end if;
end $$;
do $$ begin
  perform public.create_spark(pg_temp.spark('22222222-0000-4000-8000-000000000002', 'A loop of kindness here', 'public', '22222222-0000-4000-8000-000000000002'));
  raise exception 'FAIL: self parent accepted';
exception when others then if sqlerrm like 'FAIL%' then raise; end if;
end $$;
-- Child spark of A's public spark.
select public.create_spark(pg_temp.spark('22222222-0000-4000-8000-000000000003', 'Inspired: I helped too today.', 'public', '11111111-0000-4000-8000-000000000001')) is not null as ok;
reset role;

-- 3. Random gift: no self-claim, real gifts before demo, single recipient.
select pg_temp.as_user(:A);
set role authenticated;
select public.send_random_gift(pg_temp.spark('33333333-0000-4000-8000-000000000001', 'Dear stranger, you are doing great.', 'private')) is not null as sent;
do $$ declare g jsonb := public.claim_random_gift();
begin
  if g is not null and g->>'text' = 'Dear stranger, you are doing great.' then raise exception 'FAIL: self-claim'; end if;
end $$;
reset role;
select pg_temp.as_user(:B);
set role authenticated;
select public.claim_random_gift()->>'giftId' as b_gift \gset
do $$ begin
  if (select jsonb_array_length(public.my_inbox())) <> 1 then raise exception 'FAIL: B inbox'; end if;
  if (public.my_inbox()->0->>'text') <> 'Dear stranger, you are doing great.' then raise exception 'FAIL: real gift should come first'; end if;
  if (public.my_inbox()->0) ? 'senderId' then raise exception 'FAIL: sender leaked'; end if;
end $$;
-- 4. SmileBack: recipient only, one per gift, sender sees it anonymously.
select public.react_to_gift(:'b_gift', 'smile', 'This made my morning');
select public.react_to_gift(:'b_gift', 'thanks', null);
reset role;
do $$ begin
  if (select count(*) from public.reactions) <> 1 then raise exception 'FAIL: reaction not unique'; end if;
end $$;
select pg_temp.as_user(:C);
set role authenticated;
do $$ begin
  perform public.react_to_gift((select null::uuid), 'smile', null);
  raise exception 'FAIL: C reacted';
exception when others then if sqlerrm not like 'FORBIDDEN:%' then raise; end if;
end $$;
reset role;
select pg_temp.as_user(:A);
set role authenticated;
do $$ declare r jsonb := public.my_ripple();
begin
  if (r->>'smileBacks')::int <> 1 or (r->>'acceptedGifts')::int <> 1 then raise exception 'FAIL: ripple counts %', r; end if;
  if (r->'sentGifts'->0->'reaction'->>'type') <> 'thanks' then raise exception 'FAIL: reaction type'; end if;
  if r::text like '%bbbbbbbb%' then raise exception 'FAIL: recipient identity leaked'; end if;
  if jsonb_array_length(r->'descendants') <> 1 then raise exception 'FAIL: descendants %', r->'descendants'; end if;
end $$;

-- 5. Mission completion is idempotent.
do $$ begin
  if (public.complete_mission('mission-evergreen-thanks')->>'alreadyCompleted')::boolean then raise exception 'FAIL: first completion'; end if;
  if not (public.complete_mission('mission-evergreen-thanks')->>'alreadyCompleted')::boolean then raise exception 'FAIL: second completion'; end if;
end $$;

-- 6. QR gift lifecycle.
select public.create_qr_gift(pg_temp.spark('44444444-0000-4000-8000-000000000001', 'Thank you for the coffee chat!', 'private'), null)->>'token' as tok \gset
select public.view_qr_gift(:'tok')->>'state' = 'own_gift' as own_ok \gset
\if :own_ok
\else
  \echo 'FAIL: own gift state' \quit
\endif
reset role;
select pg_temp.as_user(null);
set role anon;
select public.view_qr_gift(:'tok')->>'state' = 'valid' as anon_view_ok \gset
\if :anon_view_ok
\else
  \echo 'FAIL: anon view' \quit
\endif
select public.view_qr_gift('not-a-real-token-at-all')->>'state' = 'invalid' as invalid_ok \gset
\if :invalid_ok
\else
  \echo 'FAIL: invalid token' \quit
\endif
reset role;
select pg_temp.as_user(:B);
set role authenticated;
select public.claim_qr_gift(:'tok')->>'state' = 'claimed_by_you' as b_claim \gset
select public.claim_qr_gift(:'tok')->>'state' = 'claimed_by_you' as b_claim_again \gset
reset role;
select pg_temp.as_user(:C);
set role authenticated;
select public.claim_qr_gift(:'tok')->>'state' = 'already_claimed' as c_claim \gset
reset role;
\if :b_claim
\else
  \echo 'FAIL: qr claim' \quit
\endif
\if :b_claim_again
\else
  \echo 'FAIL: qr repeat view' \quit
\endif
\if :c_claim
\else
  \echo 'FAIL: qr double claim' \quit
\endif
-- Expired token.
select pg_temp.as_user(:A);
set role authenticated;
select public.create_qr_gift(null, '11111111-0000-4000-8000-000000000001')->>'token' as tok2 \gset
reset role;
update public.gifts set expires_at = now() - interval '1 minute' where token_hash = encode(extensions.digest(:'tok2', 'sha256'), 'hex');
select pg_temp.as_user(:C);
set role authenticated;
select public.claim_qr_gift(:'tok2')->>'state' = 'expired' as expired_ok \gset
reset role;
\if :expired_ok
\else
  \echo 'FAIL: expired token' \quit
\endif

-- 7. Recipient may build on a private gift spark; others may not.
select pg_temp.as_user(:B);
set role authenticated;
select public.get_spark('44444444-0000-4000-8000-000000000001') is not null as b_sees_gift_spark \gset
reset role;
select pg_temp.as_user(:C);
set role authenticated;
select public.get_spark('44444444-0000-4000-8000-000000000001') is null as c_blocked \gset
reset role;
\if :b_sees_gift_spark
\else
  \echo 'FAIL: recipient cannot load gift spark' \quit
\endif
\if :c_blocked
\else
  \echo 'FAIL: private spark leaked' \quit
\endif

-- 8. Admin reset is not callable by users.
select pg_temp.as_user(:A);
set role authenticated;
do $$ begin
  perform public.admin_reset_demo();
  raise exception 'FAIL: admin reset callable';
exception when insufficient_privilege then null;
end $$;
reset role;

-- 9. A public Spark in a Landkreis town (Freising) is accepted with its Landkreis code.
select pg_temp.as_user(:A);
set role authenticated;
select (public.create_spark(jsonb_build_object('id', '55555555-0000-4000-8000-000000000001', 'kind', 'helped', 'category', 'kindness',
  'text', 'Helped at the Freising market today.', 'visibility', 'public', 'districtCode', 'LK09178', 'landmarkId', 'freising',
  'lat', 48.4008, 'lng', 11.744, 'dna', jsonb_build_object('motif', jsonb_build_array(0,2,3,5), 'generation', 0)))->>'districtCode') = 'LK09178' as lk_ok \gset
reset role;
\if :lk_ok
\else
  \echo 'FAIL: Landkreis spark' \quit
\endif

\echo 'ALL RPC CHECKS PASSED'
