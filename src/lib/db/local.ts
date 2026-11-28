import { moderateText } from '../moderation';
import { demoSparks, DEMO_STRANGER_MESSAGES, EVERGREEN_MISSIONS, verifiedStories, VERIFIED_RETRIEVED_AT } from '../../data/seed';
import { generateDNA, type HappinessDNA } from '../../features/music/dna';
import { BackendError, type Backend, type InboxGift, type MyRipple, type NewSpark, type PublicSpark, type QrGiftView, type ReactionType, type SentGift } from './types';
import { randomToken, sha256 } from './token';

// Local demo mode: everything lives in this browser's localStorage. Tabs of the same browser share it,
// so two tabs with different personas can play sender and recipient. Cross-device needs Supabase.
const KEY = 'munison-local-v1';
const QR_TTL_MS = 7 * 86400_000;
const RATE_LIMIT_PER_HOUR = 20;

interface StoredSpark extends Omit<PublicSpark, 'isMine'> {
  authorId: string;
  visibility: 'public' | 'private';
  deletedAt: string | null;
}
interface StoredGift {
  id: string;
  sparkId: string;
  senderId: string;
  recipientId: string | null;
  channel: 'random' | 'qr';
  status: 'queued' | 'claimed' | 'revoked' | 'expired';
  tokenHash: string | null;
  expiresAt: string | null;
  createdAt: string;
  claimedAt: string | null;
  readAt: string | null;
  isDemo: boolean;
}
interface StoredReaction {
  giftId: string;
  authorId: string;
  type: ReactionType;
  text: string | null;
  createdAt: string;
}
interface DB {
  version: 1;
  sparks: StoredSpark[];
  gifts: StoredGift[];
  reactions: StoredReaction[];
  completions: { missionId: string; userId: string; completedAt: string }[];
  reports: { reporterId: string; targetType: string; targetId: string; reason: string; createdAt: string }[];
}

const DEMO_SENDER = 'demo-sender';

function seed(): DB {
  const sparks: StoredSpark[] = demoSparks().map((s) => ({ ...s, authorId: DEMO_SENDER, visibility: 'public', deletedAt: null }));
  const gifts: StoredGift[] = [];
  DEMO_STRANGER_MESSAGES.forEach((m, i) => {
    const id = crypto.randomUUID();
    const createdAt = new Date(Date.now() - (i + 1) * 3600_000).toISOString();
    sparks.push({
      id, parentId: null, missionId: null, kind: 'message', category: m.category, text: m.text, emotion: null, districtCode: null, landmarkId: null, lat: null, lng: null,
      dna: generateDNA({ sparkId: id, category: m.category, profileId: 'default' }), createdAt, isDemo: true, authorId: DEMO_SENDER, visibility: 'private', deletedAt: null,
    });
    gifts.push({ id: crypto.randomUUID(), sparkId: id, senderId: DEMO_SENDER, recipientId: null, channel: 'random', status: 'queued', tokenHash: null, expiresAt: null, createdAt, claimedAt: null, readAt: null, isDemo: true });
  });
  return { version: 1, sparks, gifts, reactions: [], completions: [], reports: [] };
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch {
    /* corrupted or blocked storage: start fresh */
  }
  const db = seed();
  save(db, false);
  return db;
}

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('munison') : null;

function save(db: DB, notify: 'sparks' | 'inbox' | false = false) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new BackendError('network', 'Your browser blocked local storage, so nothing could be saved.');
  }
  if (notify) channel?.postMessage(notify);
}

export function personaKey() {
  return 'munison-persona';
}

function currentUserId(): string {
  try {
    const persona = sessionStorage.getItem(personaKey());
    if (persona) return persona;
    let id = localStorage.getItem('munison-user');
    if (!id) {
      id = `guest-${crypto.randomUUID()}`;
      localStorage.setItem('munison-user', id);
    }
    return id;
  } catch {
    return 'guest-ephemeral';
  }
}

export function resetLocalDemo() {
  localStorage.removeItem(KEY);
  channel?.postMessage('sparks');
}

function toPublic(s: StoredSpark, uid: string): PublicSpark {
  const { authorId, visibility: _v, deletedAt: _d, ...rest } = s;
  return { ...rest, isMine: authorId === uid };
}

function checkText(text: string) {
  const m = moderateText(text);
  if (!m.ok) throw new BackendError('moderation', m.reason);
  return m.text;
}

function insertSpark(db: DB, uid: string, s: NewSpark): StoredSpark {
  const text = checkText(s.text);
  const recent = db.sparks.filter((x) => x.authorId === uid && Date.now() - Date.parse(x.createdAt) < 3600_000).length;
  if (recent >= RATE_LIMIT_PER_HOUR) throw new BackendError('rate_limited', 'You have shared a lot this hour. Take a breather and come back soon.');
  if (s.parentId) {
    const parent = db.sparks.find((p) => p.id === s.parentId && !p.deletedAt);
    if (!parent || (parent.visibility !== 'public' && parent.authorId !== uid && !db.gifts.some((g) => g.sparkId === parent.id && g.recipientId === uid)))
      throw new BackendError('invalid', 'The Spark that inspired this one is no longer available.');
    if (s.parentId === s.id) throw new BackendError('invalid', 'A Spark cannot inspire itself.');
  }
  if (db.sparks.some((x) => x.id === s.id)) return db.sparks.find((x) => x.id === s.id)!;
  const row: StoredSpark = {
    ...s,
    text,
    lat: s.visibility === 'public' ? s.lat : null,
    lng: s.visibility === 'public' ? s.lng : null,
    createdAt: new Date().toISOString(),
    isDemo: false,
    authorId: uid,
    deletedAt: null,
  };
  db.sparks.push(row);
  return row;
}

function expireGifts(db: DB) {
  const now = Date.now();
  for (const g of db.gifts) if (g.status === 'queued' && g.expiresAt && Date.parse(g.expiresAt) < now) g.status = 'expired';
}

function inboxRow(db: DB, g: StoredGift, uid: string): InboxGift {
  const s = db.sparks.find((x) => x.id === g.sparkId)!;
  const r = db.reactions.find((x) => x.giftId === g.id && x.authorId === uid);
  return { giftId: g.id, channel: g.channel, text: s.text, dna: s.dna, sparkId: s.id, claimedAt: g.claimedAt!, readAt: g.readAt, isDemo: g.isDemo, myReaction: r ? { type: r.type, text: r.text } : null };
}

export function createLocalBackend(): Backend {
  let uid = currentUserId();
  const stories = verifiedStories();

  return {
    mode: 'local',
    async init() {
      uid = currentUserId();
      load();
      return { userId: uid };
    },
    async listNews() {
      return { stories, lastUpdated: VERIFIED_RETRIEVED_AT };
    },
    async listMissions() {
      return [...stories.flatMap((s) => (s.mission ? [s.mission] : [])), ...EVERGREEN_MISSIONS];
    },
    async completeMission(missionId) {
      const db = load();
      if (db.completions.some((c) => c.missionId === missionId && c.userId === uid)) return { alreadyCompleted: true };
      db.completions.push({ missionId, userId: uid, completedAt: new Date().toISOString() });
      save(db);
      return { alreadyCompleted: false };
    },
    async myCompletedMissionIds() {
      return load().completions.filter((c) => c.userId === uid).map((c) => c.missionId);
    },
    async listPublicSparks() {
      return load().sparks.filter((s) => s.visibility === 'public' && !s.deletedAt).map((s) => toPublic(s, uid));
    },
    async getSpark(id) {
      const s = load().sparks.find((x) => x.id === id && !x.deletedAt);
      const db = load();
      if (!s || (s.visibility !== 'public' && s.authorId !== uid && !db.gifts.some((g) => g.sparkId === s.id && g.recipientId === uid))) return null;
      return toPublic(s, uid);
    },
    async createSpark(s) {
      const db = load();
      const row = insertSpark(db, uid, s);
      if (s.missionId && !db.completions.some((c) => c.missionId === s.missionId && c.userId === uid))
        db.completions.push({ missionId: s.missionId, userId: uid, completedAt: new Date().toISOString() });
      save(db, 'sparks');
      return toPublic(row, uid);
    },
    async sendRandomGift(s) {
      const db = load();
      const row = insertSpark(db, uid, { ...s, visibility: 'private', lat: null, lng: null });
      const id = crypto.randomUUID();
      db.gifts.push({ id, sparkId: row.id, senderId: uid, recipientId: null, channel: 'random', status: 'queued', tokenHash: null, expiresAt: null, createdAt: new Date().toISOString(), claimedAt: null, readAt: null, isDemo: false });
      save(db, 'inbox');
      return { giftId: id };
    },
    async claimRandomGift() {
      const db = load();
      // Real messages from other people first; seeded demo messages only when none are waiting.
      const queued = db.gifts
        .filter((g) => g.channel === 'random' && g.status === 'queued' && g.senderId !== uid)
        .sort((a, b) => Number(a.isDemo) - Number(b.isDemo) || a.createdAt.localeCompare(b.createdAt));
      const g = queued[0];
      if (!g) return null;
      g.status = 'claimed';
      g.recipientId = uid;
      g.claimedAt = new Date().toISOString();
      save(db, 'inbox');
      return inboxRow(db, g, uid);
    },
    async createQrGift(input) {
      const db = load();
      let sparkId: string;
      if ('spark' in input) sparkId = insertSpark(db, uid, input.spark).id;
      else {
        const s = db.sparks.find((x) => x.id === input.sparkId && x.authorId === uid && !x.deletedAt);
        if (!s) throw new BackendError('forbidden', 'You can only pass on your own Sparks.');
        sparkId = s.id;
      }
      const token = randomToken();
      const id = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + QR_TTL_MS).toISOString();
      db.gifts.push({ id, sparkId, senderId: uid, recipientId: null, channel: 'qr', status: 'queued', tokenHash: await sha256(token), expiresAt, createdAt: new Date().toISOString(), claimedAt: null, readAt: null, isDemo: false });
      save(db, 'inbox');
      return { token, giftId: id, expiresAt };
    },
    async viewQrGift(token) {
      const db = load();
      expireGifts(db);
      const hash = await sha256(token);
      const g = db.gifts.find((x) => x.tokenHash === hash);
      if (!g) return { state: 'invalid' };
      const s = db.sparks.find((x) => x.id === g.sparkId)!;
      if (g.senderId === uid) return { state: 'own_gift', text: s.text, dna: s.dna };
      if (g.status === 'claimed') return g.recipientId === uid ? { state: 'claimed_by_you', giftId: g.id, sparkId: s.id, text: s.text, dna: s.dna } : { state: 'already_claimed' };
      if (g.status === 'revoked') return { state: 'revoked' };
      if (g.status === 'expired') return { state: 'expired' };
      return { state: 'valid', text: s.text, dna: s.dna, expiresAt: g.expiresAt! };
    },
    async claimQrGift(token) {
      const db = load();
      expireGifts(db);
      const hash = await sha256(token);
      const g = db.gifts.find((x) => x.tokenHash === hash);
      if (!g) return { state: 'invalid' };
      const s = db.sparks.find((x) => x.id === g.sparkId)!;
      if (g.senderId === uid) return { state: 'own_gift', text: s.text, dna: s.dna };
      if (g.status === 'queued') {
        g.status = 'claimed';
        g.recipientId = uid;
        g.claimedAt = new Date().toISOString();
        save(db, 'inbox');
      }
      const view: QrGiftView = g.recipientId === uid ? { state: 'claimed_by_you', giftId: g.id, sparkId: s.id, text: s.text, dna: s.dna } : { state: g.status === 'claimed' ? 'already_claimed' : (g.status as 'expired' | 'revoked') };
      return view;
    },
    async revokeGift(giftId) {
      const db = load();
      const g = db.gifts.find((x) => x.id === giftId && x.senderId === uid);
      if (!g) throw new BackendError('not_found', 'Gift not found.');
      if (g.status === 'queued') g.status = 'revoked';
      save(db, 'inbox');
    },
    async inbox() {
      const db = load();
      return db.gifts
        .filter((g) => g.recipientId === uid && g.status === 'claimed')
        .sort((a, b) => (b.claimedAt ?? '').localeCompare(a.claimedAt ?? ''))
        .map((g) => inboxRow(db, g, uid));
    },
    async markRead(giftId) {
      const db = load();
      const g = db.gifts.find((x) => x.id === giftId && x.recipientId === uid);
      if (g && !g.readAt) {
        g.readAt = new Date().toISOString();
        save(db);
      }
    },
    async react(giftId, type, text) {
      const db = load();
      const g = db.gifts.find((x) => x.id === giftId && x.recipientId === uid);
      if (!g) throw new BackendError('forbidden', 'You can only react to gifts you received.');
      const clean = text?.trim() ? checkText(text) : null;
      db.reactions = db.reactions.filter((r) => !(r.giftId === giftId && r.authorId === uid));
      if (type) db.reactions.push({ giftId, authorId: uid, type, text: clean, createdAt: new Date().toISOString() });
      save(db, 'inbox');
    },
    async myRipple(): Promise<MyRipple> {
      const db = load();
      expireGifts(db);
      const mine = db.sparks.filter((s) => s.authorId === uid && !s.deletedAt);
      const mineIds = new Set(mine.map((s) => s.id));
      // Walk explicit parent links downwards; only public descendants of other people are shown.
      const descendants: MyRipple['descendants'] = [];
      const frontier = [...mineIds];
      const seen = new Set(frontier);
      while (frontier.length) {
        const pid = frontier.shift()!;
        for (const c of db.sparks.filter((s) => s.parentId === pid && !s.deletedAt)) {
          if (seen.has(c.id)) continue;
          seen.add(c.id);
          frontier.push(c.id);
          if (c.authorId !== uid && c.visibility === 'public')
            descendants.push({ id: c.id, parentId: pid, createdAt: c.createdAt, districtCode: c.districtCode, landmarkId: c.landmarkId, generation: c.dna.generation, text: c.text, isDemo: c.isDemo });
        }
      }
      const sent = db.gifts.filter((g) => g.senderId === uid);
      const sentGifts: SentGift[] = sent
        .map((g) => {
          const r = db.reactions.find((x) => x.giftId === g.id);
          return { giftId: g.id, channel: g.channel, text: db.sparks.find((s) => s.id === g.sparkId)?.text ?? '', status: g.status, createdAt: g.createdAt, claimedAt: g.claimedAt, expiresAt: g.expiresAt, reaction: r ? { type: r.type, text: r.text } : null };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return {
        sparks: mine.map((s) => toPublic(s, uid)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        descendants,
        sentGifts,
        acceptedGifts: sent.filter((g) => g.status === 'claimed').length,
        receivedGifts: db.gifts.filter((g) => g.recipientId === uid).length,
        districts: [...new Set(mine.filter((s) => s.visibility === 'public').map((s) => s.districtCode).filter((d): d is string => !!d))],
        smileBacks: sentGifts.filter((g) => g.reaction).length,
        missionsCompleted: db.completions.filter((c) => c.userId === uid).length,
      };
    },
    async report(targetType, targetId, reason) {
      const db = load();
      db.reports.push({ reporterId: uid, targetType, targetId, reason: reason.slice(0, 300), createdAt: new Date().toISOString() });
      // Local mode has no reviewer, so a reported Spark is hidden right away.
      if (targetType === 'spark') {
        const s = db.sparks.find((x) => x.id === targetId);
        if (s && s.authorId !== uid) s.deletedAt = new Date().toISOString();
      }
      save(db, 'sparks');
    },
    async deleteSpark(id) {
      const db = load();
      const s = db.sparks.find((x) => x.id === id && x.authorId === uid);
      if (!s) throw new BackendError('forbidden', 'You can only delete your own Sparks.');
      s.deletedAt = new Date().toISOString();
      s.text = '';
      save(db, 'sparks');
    },
    subscribe(onChange) {
      const handler = (e: MessageEvent) => onChange(e.data === 'inbox' ? 'inbox' : 'sparks');
      channel?.addEventListener('message', handler);
      const storage = (e: StorageEvent) => {
        if (e.key === KEY) {
          onChange('sparks');
          onChange('inbox');
        }
      };
      window.addEventListener('storage', storage);
      return () => {
        channel?.removeEventListener('message', handler);
        window.removeEventListener('storage', storage);
      };
    },
  };
}

export type { HappinessDNA };
