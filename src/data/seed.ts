import verified from './news.verified.json';
import abendzeitung from './news.az.json';
import { VerifiedStorySchema } from '../lib/news/schema';
import { canonicalUrl, contentHash, resolveDistrictHint } from '../lib/news/normalize';
import type { Mission, NewsStory, PublicSpark, SparkKind } from '../lib/db/types';
import { generateDNA, type Category, type Emotion } from '../features/music/dna';
import { DISTRICT_BY_CODE, LANDMARK_BY_ID, resolveProfile } from '../lib/geo/places';

export const VERIFIED_RETRIEVED_AT = '2026-11-28';

// Stable ids so the same story keeps its id across reloads and in the SQL seed.
const idFor = (prefix: string, key: string) => `${prefix}-${contentHash(key, '')}`;

export function verifiedStories(): NewsStory[] {
  const all = [...(verified as unknown[]), ...(abendzeitung as unknown[])];
  return all.flatMap((raw) => {
    const parsed = VerifiedStorySchema.safeParse(raw);
    if (!parsed.success) return [];
    const s = parsed.data;
    const url = canonicalUrl(s.url);
    const id = idFor('news', url);
    const geo = resolveDistrictHint(s.districtHint);
    const mission: Mission = {
      id: idFor('mission', url),
      newsId: id,
      title: s.mission.title,
      description: s.mission.description,
      steps: s.mission.steps,
      estimatedMinutes: s.mission.estimatedMinutes,
      accessibilityNotes: s.mission.accessibilityNotes ?? null,
      category: s.category,
      aiGenerated: true,
    };
    return [
      {
        id,
        canonicalUrl: url,
        publisher: s.publisher,
        title: s.titleEn ?? s.title,
        originalTitle: s.titleEn ? s.title : null,
        summary: s.summary,
        evidence: s.evidence,
        publishedAt: s.publishedAt,
        fetchedAt: s.retrievedAt,
        districtCode: geo.districtCode,
        placeHint: geo.districtCode ? null : s.districtHint,
        category: s.category,
        source: 'verified_cache' as const,
        aiSummary: true,
        mission,
      },
    ];
  }).sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

// Evergreen pool used when no story-linked mission is left for today.
export const EVERGREEN_MISSIONS: Mission[] = [
  { id: 'mission-evergreen-thanks', newsId: null, title: 'Thank someone who keeps Munich running', description: 'Bus drivers, cleaners, librarians, bakers: say a genuine thank-you to someone whose work you usually take for granted.', steps: ['Notice someone doing everyday work today.', 'Say thank you and, if it feels right, name one specific thing.'], estimatedMinutes: 2, accessibilityNotes: 'A written note or a kind online review works too.', category: 'gratitude', aiGenerated: false },
  { id: 'mission-evergreen-walk', newsId: null, title: 'Invite someone for a short walk', description: 'Ask a friend, neighbour or colleague to join you for a 15-minute walk, or take one yourself and notice three nice details.', steps: ['Pick a route you already know.', 'Invite someone, or go solo.', 'Notice three things that make you smile.'], estimatedMinutes: 15, accessibilityNotes: 'A wheelchair-friendly route or a spot by a window works just as well.', category: 'self-care', aiGenerated: false },
  { id: 'mission-evergreen-note', newsId: null, title: 'Leave a kind word', description: 'Write a short encouraging message and send it to a stranger through Dear Stranger.', steps: ['Open Spread → Dear Stranger.', 'Write something you would love to read today.'], estimatedMinutes: 3, accessibilityNotes: 'Fully in-app; works anywhere.', category: 'kindness', aiGenerated: false },
];

interface DemoSparkDef {
  key: string;
  kind: SparkKind;
  category: Category;
  emotion: Emotion | null;
  text: string;
  landmarkId?: string;
  districtCode?: string;
  hoursAgo: number;
  parentKey?: string;
}

// Clearly labelled demo content: invented example acts, not real citizen reports.
const DEMO_SPARKS: DemoSparkDef[] = [
  { key: 'olymp-1', kind: 'helped', category: 'kindness', emotion: 'joyful', text: 'Helped a family find the right U-Bahn exit after the concert.', landmarkId: 'olympiapark', hoursAgo: 3 },
  { key: 'schwab-1', kind: 'smiled', category: 'gratitude', emotion: 'playful', text: 'The barista drew a tiny pretzel in my latte foam.', districtCode: '04', hoursAgo: 5, parentKey: 'olymp-1' },
  { key: 'eg-1', kind: 'moment', category: 'environment', emotion: 'calm', text: 'Morning fog over the meadow, joggers waving to each other.', landmarkId: 'englischer-garten', hoursAgo: 6 },
  { key: 'isar-1', kind: 'helped', category: 'environment', emotion: 'hopeful', text: 'Picked up litter on the riverbank with two strangers who joined in.', landmarkId: 'isar', hoursAgo: 8, parentKey: 'eg-1' },
  { key: 'alt-1', kind: 'gratitude', category: 'gratitude', emotion: 'grateful', text: 'A stranger held the door and the umbrella for my grandmother.', landmarkId: 'marienplatz', hoursAgo: 2 },
  { key: 'max-1', kind: 'place', category: 'discovery', emotion: 'calm', text: 'Found a quiet courtyard bench perfect for reading.', districtCode: '03', hoursAgo: 10 },
  { key: 'glock-1', kind: 'other', category: 'creativity', emotion: 'joyful', text: 'Street musicians let kids play their tambourine.', landmarkId: 'glockenbach', hoursAgo: 4 },
  { key: 'haid-1', kind: 'helped', category: 'community', emotion: 'hopeful', text: 'Our house swapped spare plants in the stairwell today.', districtCode: '05', hoursAgo: 12, parentKey: 'max-1' },
  { key: 'send-1', kind: 'smiled', category: 'kindness', emotion: 'grateful', text: 'Neighbour left fresh herbs on everyone’s doorstep.', districtCode: '06', hoursAgo: 20 },
  { key: 'milb-1', kind: 'mission', category: 'community', emotion: 'playful', text: 'Completed a Daily Good: said thank you to our bus driver.', districtCode: '11', hoursAgo: 7 },
  { key: 'bog-1', kind: 'moment', category: 'environment', emotion: 'calm', text: 'Watched the sunset from the Isar bridge with an old friend.', districtCode: '13', hoursAgo: 26 },
  { key: 'pas-1', kind: 'helped', category: 'kindness', emotion: 'joyful', text: 'Carried a stroller up the S-Bahn stairs.', districtCode: '21', hoursAgo: 9, parentKey: 'alt-1' },
];

export const DEMO_EPOCH_KEY = 'munison-demo-epoch';

function demoId(key: string) {
  // Deterministic UUID-shaped id so DNA stays stable for the demo set.
  const h = (n: number) => contentHash(`${key}:${n}`, '');
  const a = h(1) + h(2) + h(3) + h(4);
  return `${a.slice(0, 8)}-${a.slice(8, 12)}-4${a.slice(13, 16)}-a${a.slice(17, 20)}-${a.slice(20, 32)}`;
}

export function demoSparks(now = Date.now()): PublicSpark[] {
  const byKey = new Map<string, PublicSpark>();
  for (const d of DEMO_SPARKS) {
    const id = demoId(d.key);
    const center = d.landmarkId ? LANDMARK_BY_ID[d.landmarkId].center : DISTRICT_BY_CODE[d.districtCode!].center;
    const res = resolveProfile({ landmarkId: d.landmarkId ?? null, districtCode: d.districtCode ?? null });
    const parent = d.parentKey ? byKey.get(d.parentKey) : undefined;
    const dna = generateDNA({ sparkId: id, category: d.category, emotion: d.emotion, profileId: res.profileId, parent: parent ? { ...parent.dna, id: parent.id } : undefined });
    const jitter = (contentHash(d.key, '').charCodeAt(0) % 7) / 2000;
    byKey.set(d.key, {
      id,
      parentId: parent?.id ?? null,
      missionId: null,
      kind: d.kind,
      category: d.category,
      text: d.text,
      emotion: d.emotion,
      districtCode: d.districtCode ?? null,
      landmarkId: d.landmarkId ?? null,
      lat: center[0] + jitter,
      lng: center[1] - jitter,
      dna,
      createdAt: new Date(now - d.hoursAgo * 3600_000).toISOString(),
      isDemo: true,
      isMine: false,
    });
  }
  return [...byKey.values()];
}

export const DEMO_STRANGER_MESSAGES = [
  { category: 'kindness' as Category, text: 'Whoever reads this: you are doing better than you think. Munich is lucky to have you.' },
  { category: 'gratitude' as Category, text: 'Today I noticed the first snow on the Alps from the S-Bahn. I hope you get a view like that soon.' },
  { category: 'self-care' as Category, text: 'Take a slow breath and a warm drink. You deserve a gentle afternoon.' },
];
