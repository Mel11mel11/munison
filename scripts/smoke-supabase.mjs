// End-to-end smoke test against a real Supabase project with two anonymous users.
// Usage: node --env-file=.env scripts/smoke-supabase.mjs
// It creates a few test rows and soft-deletes its public Spark at the end.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
const mk = () => createClient(url, key, { auth: { persistSession: false } });
const A = mk();
const B = mk();
const C = mk();
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`);
  if (!ok) failed++;
};
const rpc = async (c, fn, args) => {
  const { data, error } = await c.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data;
};
const spark = (text, visibility, parentId = null) => ({
  id: randomUUID(), parentId, missionId: null, kind: 'helped', category: 'kindness', text, emotion: null, visibility,
  districtCode: '04', landmarkId: null, lat: 48.168, lng: 11.5697,
  dna: { algorithmVersion: 1, motif: [0, 1, 2, 3, 0], durations: [1, 1, 1, 1, 2], profileId: 'schwabing', generation: 0 },
});

for (const [n, c] of [['A', A], ['B', B], ['C', C]]) {
  const { data, error } = await c.auth.signInAnonymously();
  check(`anonymous sign-in ${n}`, !error && !!data.user, error?.message);
}

const pub = await rpc(A, 'create_spark', { p: spark('[smoke test] public spark, will be removed', 'public') });
check('create public spark', pub.isMine === true && pub.lat === 48.168);
const listed = await rpc(B, 'list_public_sparks', { p_limit: 500 });
check('B sees it via list_public_sparks without author', listed.some((s) => s.id === pub.id) && !listed.some((s) => 'authorId' in s));
const { data: bTable } = await B.from('sparks').select('id');
check('B cannot read others sparks from table', (bTable ?? []).length === 0);
const { error: giftsErr } = await B.from('gifts').select('id');
check('gifts table not readable', !!giftsErr, giftsErr?.message);

const { error: modErr } = await A.rpc('create_spark', { p: spark('visit www.spam.com today', 'public') });
check('moderation rejects links', /MODERATION/.test(modErr?.message ?? ''));

await rpc(A, 'send_random_gift', { p: spark('[smoke test] Dear stranger, have a lovely day!', 'private') });
const got = await rpc(B, 'claim_random_gift');
check('B claims A\'s real message first', got?.text === '[smoke test] Dear stranger, have a lovely day!', got?.text);
check('inbox hides sender', got && !('senderId' in got));
await rpc(B, 'react_to_gift', { p_gift_id: got.giftId, p_type: 'smile', p_text: null });
const { error: cReact } = await C.rpc('react_to_gift', { p_gift_id: got.giftId, p_type: 'smile', p_text: null });
check('C cannot react to B\'s gift', /FORBIDDEN/.test(cReact?.message ?? ''));

const qr = await rpc(A, 'create_qr_gift', { p_spark: spark('[smoke test] Thanks for the help!', 'private'), p_spark_id: null });
check('A creates QR gift', typeof qr.token === 'string' && qr.token.length > 20);
check('A sees own_gift', (await rpc(A, 'view_qr_gift', { p_token: qr.token })).state === 'own_gift');
check('anon/B view is valid', (await rpc(B, 'view_qr_gift', { p_token: qr.token })).state === 'valid');
const bClaim = await rpc(B, 'claim_qr_gift', { p_token: qr.token });
check('B claims QR', bClaim.state === 'claimed_by_you' && !!bClaim.sparkId);
check('B repeat view is idempotent', (await rpc(B, 'claim_qr_gift', { p_token: qr.token })).state === 'claimed_by_you');
check('C sees already_claimed', (await rpc(C, 'claim_qr_gift', { p_token: qr.token })).state === 'already_claimed');
check('invalid token handled', (await rpc(C, 'view_qr_gift', { p_token: 'not-a-real-token-xyz' })).state === 'invalid');

const child = await rpc(B, 'create_spark', { p: spark('[smoke test] inspired child, will be removed', 'public', pub.id) });
check('B creates linked child spark', child.parentId === pub.id);

const ripple = await rpc(A, 'my_ripple');
check('A ripple: SmileBack + accepted gifts + descendant', ripple.smileBacks === 1 && ripple.acceptedGifts === 2 && ripple.descendants.length === 1, JSON.stringify({ s: ripple.smileBacks, a: ripple.acceptedGifts, d: ripple.descendants.length }));
check('A ripple hides recipient identity', !JSON.stringify(ripple).includes((await B.auth.getUser()).data.user.id));

const missions = await A.from('missions').select('id').eq('status', 'published').limit(1);
const m = missions.data?.[0]?.id;
const c1 = await rpc(A, 'complete_mission', { p_mission_id: m });
const c2 = await rpc(A, 'complete_mission', { p_mission_id: m });
check('mission completion idempotent', c1.alreadyCompleted === false && c2.alreadyCompleted === true);

const { error: adminErr } = await A.rpc('admin_reset_demo');
check('admin reset blocked for users', !!adminErr, adminErr?.message);

// Realtime: B subscribes to city_events, A publishes a spark.
const evt = await new Promise((resolve) => {
  const t = setTimeout(() => resolve(false), 8000);
  const ch = B.channel('smoke').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'city_events' }, () => {
    clearTimeout(t);
    resolve(true);
    B.removeChannel(ch);
  });
  ch.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') await rpc(A, 'create_spark', { p: spark('[smoke test] realtime ping, will be removed', 'public') }).then((s) => rpc(A, 'delete_my_spark', { p_id: s.id }));
  });
});
check('realtime city_events delivered', evt === true);

await rpc(B, 'delete_my_spark', { p_id: child.id });
await rpc(A, 'delete_my_spark', { p_id: pub.id });
const after = await rpc(C, 'list_public_sparks', { p_limit: 500 });
check('test sparks removed from map', !after.some((s) => s.id === pub.id || s.id === child.id));
console.log(failed ? `\n${failed} check(s) failed` : '\nALL SUPABASE CHECKS PASSED');
process.exit(failed ? 1 : 0);
