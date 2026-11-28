import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { BackendError, type Backend, type InboxGift, type Mission, type MyRipple, type NewsStory, type PublicSpark, type QrGiftView } from './types';
import { EVERGREEN_MISSIONS } from '../../data/seed';
import type { Category } from '../../features/music/dna';

function toError(e: { message?: string; code?: string } | null): BackendError {
  const msg = e?.message ?? 'Something went wrong.';
  const m = /^(MODERATION|RATE_LIMITED|INVALID|FORBIDDEN|NOT_FOUND): (.*)$/s.exec(msg);
  if (m) {
    const code = ({ MODERATION: 'moderation', RATE_LIMITED: 'rate_limited', INVALID: 'invalid', FORBIDDEN: 'forbidden', NOT_FOUND: 'not_found' } as const)[m[1] as 'MODERATION'];
    return new BackendError(code, m[2]);
  }
  if (/fetch|network|Failed to fetch/i.test(msg)) return new BackendError('network', 'You seem to be offline. Please try again.');
  return new BackendError('invalid', msg);
}

type Row = Record<string, unknown>;

function mapMission(r: Row): Mission {
  return {
    id: r.id as string,
    newsId: (r.news_id as string) ?? null,
    title: r.title as string,
    description: r.description as string,
    steps: r.steps as string[],
    estimatedMinutes: r.estimated_minutes as number,
    accessibilityNotes: (r.accessibility_notes as string) ?? null,
    category: r.category as Category,
    aiGenerated: r.ai_generated as boolean,
  };
}

export function createSupabaseBackend(url: string, anonKey: string): Backend {
  const sb: SupabaseClient = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  let uid = '';
  const listeners = new Set<(what: 'sparks' | 'inbox') => void>();
  let channel: RealtimeChannel | null = null;

  async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw toError(error);
    return data as T;
  }

  return {
    mode: 'supabase',
    async init() {
      const { data } = await sb.auth.getSession();
      if (data.session) {
        uid = data.session.user.id;
        return { userId: uid };
      }
      const { data: signed, error } = await sb.auth.signInAnonymously();
      if (error || !signed.user) throw toError(error ?? { message: 'Anonymous sign-in failed.' });
      uid = signed.user.id;
      return { userId: uid };
    },
    async listNews() {
      const [{ data: news, error }, { data: missions, error: mErr }] = await Promise.all([
        sb.from('news').select('*').eq('status', 'published').order('published_at', { ascending: false, nullsFirst: false }),
        sb.from('missions').select('*').eq('status', 'published'),
      ]);
      if (error || mErr) throw toError(error ?? mErr);
      const byNews = new Map((missions ?? []).filter((m) => m.news_id).map((m) => [m.news_id as string, mapMission(m)]));
      const stories: NewsStory[] = (news ?? []).map((n) => ({
        id: n.id,
        canonicalUrl: n.canonical_url,
        publisher: n.publisher,
        title: n.title,
        originalTitle: n.original_title ?? null,
        summary: n.summary,
        evidence: n.evidence,
        publishedAt: n.published_at,
        fetchedAt: n.fetched_at,
        districtCode: n.district_code,
        placeHint: n.place_hint,
        category: n.category,
        source: n.source,
        aiSummary: n.ai_summary,
        mission: byNews.get(n.id) ?? null,
      }));
      const lastUpdated = stories.reduce<string | null>((acc, s) => (!acc || s.fetchedAt > acc ? s.fetchedAt : acc), null);
      return { stories, lastUpdated };
    },
    async listMissions() {
      const { data, error } = await sb.from('missions').select('*').eq('status', 'published');
      if (error) throw toError(error);
      const list = (data ?? []).map(mapMission);
      // Evergreen missions are seeded in SQL too; fall back to the bundled copy if the table is empty.
      return list.length ? list : EVERGREEN_MISSIONS;
    },
    async completeMission(missionId) {
      return rpc('complete_mission', { p_mission_id: missionId });
    },
    async myCompletedMissionIds() {
      return rpc<string[]>('my_completed_missions');
    },
    async listPublicSparks() {
      return rpc<PublicSpark[]>('list_public_sparks', { p_limit: 500 });
    },
    async getSpark(id) {
      return rpc<PublicSpark | null>('get_spark', { p_id: id });
    },
    async createSpark(s) {
      return rpc<PublicSpark>('create_spark', { p: s });
    },
    async sendRandomGift(s) {
      return rpc('send_random_gift', { p: { ...s, visibility: 'private' } });
    },
    async claimRandomGift() {
      return rpc<InboxGift | null>('claim_random_gift');
    },
    async createQrGift(input) {
      return rpc('create_qr_gift', 'spark' in input ? { p_spark: input.spark, p_spark_id: null } : { p_spark: null, p_spark_id: input.sparkId });
    },
    async viewQrGift(token) {
      return rpc<QrGiftView>('view_qr_gift', { p_token: token });
    },
    async claimQrGift(token) {
      return rpc<QrGiftView>('claim_qr_gift', { p_token: token });
    },
    async revokeGift(giftId) {
      await rpc('revoke_gift', { p_gift_id: giftId });
    },
    async inbox() {
      return rpc<InboxGift[]>('my_inbox');
    },
    async markRead(giftId) {
      await rpc('mark_gift_read', { p_gift_id: giftId });
    },
    async react(giftId, type, text) {
      await rpc('react_to_gift', { p_gift_id: giftId, p_type: type, p_text: text });
    },
    async myRipple() {
      return rpc<MyRipple>('my_ripple');
    },
    async report(targetType, targetId, reason) {
      await rpc('report_content', { p_target_type: targetType, p_target_id: targetId, p_reason: reason });
    },
    async deleteSpark(id) {
      await rpc('delete_my_spark', { p_id: id });
    },
    subscribe(onChange) {
      // One shared realtime channel for every screen; a second channel with the same name would throw.
      listeners.add(onChange);
      if (!channel) {
        channel = sb
          .channel('munison-events')
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'city_events' }, () => listeners.forEach((l) => l('sparks')))
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user_events', filter: uid ? `user_id=eq.${uid}` : undefined }, () => listeners.forEach((l) => l('inbox')))
          .subscribe();
        // Polling fallback in case the realtime socket is blocked.
        setInterval(() => listeners.forEach((l) => l('sparks')), 30_000);
      }
      // The channel stays open for the app's lifetime: tearing it down and reopening the same topic
      // during React's mount/unmount cycles races with Supabase's async removal.
      return () => {
        listeners.delete(onChange);
      };
    },
  };
}
