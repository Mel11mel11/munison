import type { IconName } from '../../components/NavIcons';
import type { Category, Emotion, HappinessDNA } from '../../features/music/dna';

export type SparkKind = 'helped' | 'smiled' | 'moment' | 'gratitude' | 'place' | 'mission' | 'other' | 'message';

export const SPARK_KINDS: { id: SparkKind; label: string; icon: IconName; category: Category }[] = [
  { id: 'helped', label: 'I helped someone', icon: 'helping', category: 'kindness' },
  { id: 'smiled', label: 'Someone made me smile', icon: 'smile', category: 'gratitude' },
  { id: 'moment', label: 'A beautiful moment', icon: 'sunrise', category: 'discovery' },
  { id: 'gratitude', label: 'Gratitude', icon: 'flower', category: 'gratitude' },
  { id: 'place', label: 'A positive place', icon: 'pulse', category: 'discovery' },
  { id: 'mission', label: 'Daily Good completed', icon: 'check', category: 'community' },
  { id: 'other', label: 'Something else good', icon: 'spread', category: 'creativity' },
];

export const CATEGORIES: { id: Category; label: string; icon: IconName }[] = [
  { id: 'kindness', label: 'Kindness', icon: 'heart' },
  { id: 'gratitude', label: 'Gratitude', icon: 'flower' },
  { id: 'discovery', label: 'Discovery', icon: 'compass' },
  { id: 'community', label: 'Community', icon: 'people' },
  { id: 'environment', label: 'Environment', icon: 'leaf' },
  { id: 'creativity', label: 'Creativity', icon: 'pen' },
  { id: 'self-care', label: 'Self-care', icon: 'cup' },
];

export const EMOTIONS: { id: Emotion; label: string }[] = [
  { id: 'joyful', label: 'Joyful' },
  { id: 'calm', label: 'Calm' },
  { id: 'grateful', label: 'Grateful' },
  { id: 'hopeful', label: 'Hopeful' },
  { id: 'playful', label: 'Playful' },
];

export interface Mission {
  id: string;
  newsId: string | null;
  title: string;
  description: string;
  steps: string[];
  estimatedMinutes: number;
  accessibilityNotes: string | null;
  category: Category;
  aiGenerated: boolean;
}

export interface NewsStory {
  id: string;
  canonicalUrl: string;
  publisher: string;
  title: string; // English
  originalTitle: string | null; // as published, usually German
  summary: string;
  evidence: string;
  publishedAt: string | null;
  fetchedAt: string;
  districtCode: string | null;
  placeHint: string | null;
  category: Category;
  source: 'verified_cache' | 'radar';
  aiSummary: boolean;
  mission: Mission | null;
}

export interface PublicSpark {
  id: string;
  parentId: string | null;
  missionId: string | null;
  kind: SparkKind;
  category: Category;
  text: string;
  emotion: Emotion | null;
  districtCode: string | null;
  landmarkId: string | null;
  lat: number | null;
  lng: number | null;
  dna: HappinessDNA;
  createdAt: string;
  isDemo: boolean;
  isMine: boolean;
}

export interface NewSpark {
  id: string;
  parentId: string | null;
  missionId: string | null;
  kind: SparkKind;
  category: Category;
  text: string;
  emotion: Emotion | null;
  visibility: 'public' | 'private';
  districtCode: string | null;
  landmarkId: string | null;
  lat: number | null;
  lng: number | null;
  dna: HappinessDNA;
}

export type ReactionType = 'smile' | 'thanks' | 'inspired';
export const REACTIONS: { id: ReactionType; label: string; icon: IconName }[] = [
  { id: 'smile', label: 'Made me smile', icon: 'smile' },
  { id: 'thanks', label: 'Thank you', icon: 'heart' },
  { id: 'inspired', label: 'Inspired me', icon: 'spread' },
];

export interface InboxGift {
  giftId: string;
  channel: 'random' | 'qr';
  text: string;
  dna: HappinessDNA;
  sparkId: string;
  claimedAt: string;
  readAt: string | null;
  isDemo: boolean;
  myReaction: { type: ReactionType; text: string | null } | null;
}

export interface SentGift {
  giftId: string;
  channel: 'random' | 'qr';
  text: string;
  status: 'queued' | 'claimed' | 'revoked' | 'expired';
  createdAt: string;
  claimedAt: string | null;
  expiresAt: string | null;
  reaction: { type: ReactionType; text: string | null } | null;
}

export type QrGiftView =
  | { state: 'valid'; text: string; dna: HappinessDNA; expiresAt: string }
  | { state: 'claimed_by_you'; giftId: string; sparkId: string; text: string; dna: HappinessDNA }
  | { state: 'own_gift'; text: string; dna: HappinessDNA }
  | { state: 'already_claimed' | 'expired' | 'revoked' | 'invalid' };

export interface MyRipple {
  sparks: PublicSpark[]; // own sparks, public and private
  descendants: { id: string; parentId: string; createdAt: string; districtCode: string | null; landmarkId: string | null; generation: number; text: string; isDemo: boolean }[];
  sentGifts: SentGift[];
  acceptedGifts: number; // gifts of mine that someone claimed
  receivedGifts: number;
  districts: string[]; // distinct districts of my public sparks
  smileBacks: number;
  missionsCompleted: number;
}

export class BackendError extends Error {
  constructor(
    public code: 'moderation' | 'rate_limited' | 'not_found' | 'forbidden' | 'invalid' | 'network' | 'conflict',
    message: string,
  ) {
    super(message);
  }
}

export interface Backend {
  mode: 'local' | 'supabase';
  init(): Promise<{ userId: string }>;
  listNews(): Promise<{ stories: NewsStory[]; lastUpdated: string | null }>;
  listMissions(): Promise<Mission[]>;
  completeMission(missionId: string): Promise<{ alreadyCompleted: boolean }>;
  myCompletedMissionIds(): Promise<string[]>;
  listPublicSparks(): Promise<PublicSpark[]>;
  getSpark(id: string): Promise<PublicSpark | null>;
  createSpark(s: NewSpark): Promise<PublicSpark>;
  sendRandomGift(s: NewSpark): Promise<{ giftId: string }>;
  claimRandomGift(): Promise<InboxGift | null>;
  createQrGift(input: { spark: NewSpark } | { sparkId: string }): Promise<{ token: string; giftId: string; expiresAt: string }>;
  viewQrGift(token: string): Promise<QrGiftView>;
  claimQrGift(token: string): Promise<QrGiftView>;
  revokeGift(giftId: string): Promise<void>;
  inbox(): Promise<InboxGift[]>;
  markRead(giftId: string): Promise<void>;
  react(giftId: string, type: ReactionType | null, text: string | null): Promise<void>;
  myRipple(): Promise<MyRipple>;
  report(targetType: 'spark' | 'gift' | 'news', targetId: string, reason: string): Promise<void>;
  deleteSpark(id: string): Promise<void>;
  subscribe(onChange: (what: 'sparks' | 'inbox') => void): () => void;
}
