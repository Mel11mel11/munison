import type { HappinessDNA } from './dna';

export const HEARTBEAT_BPM = 96;
export const HEARTBEAT_MAX_MOTIFS = 12;
const BARS_PER_MOTIF = 2;
const BEATS_PER_BAR = 4;

export function berlinDay(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

export interface HeartbeatInput {
  id: string;
  createdAt: string;
  dna: HappinessDNA;
  isDemo: boolean;
}

export interface HeartbeatSegment {
  sparkId: string;
  profileId: string;
  startBeat: number;
  motif: number[];
  durations: number[];
  isDemo: boolean;
}

export interface HeartbeatArrangement {
  day: string;
  bpm: number;
  totalBeats: number;
  segments: HeartbeatSegment[];
  eligibleCount: number;
  includedCount: number;
  usesDemo: boolean;
  isPreview: boolean; // true when no contributions exist and only the base motif plays
}

// Quiet original base motif used when a day has no contributions.
export const BASE_MOTIF = { motif: [0, 2, 3, 2, 5], durations: [1, 1, 1, 1, 4] };

function fitDurations(durations: number[], maxBeats: number): number[] {
  const total = durations.reduce((a, b) => a + b, 0);
  if (total <= maxBeats) return durations;
  // Snap to eighth notes so the shared bar grid stays intact.
  const k = maxBeats / total;
  const out = durations.map((d) => Math.max(0.5, Math.round(d * k * 2) / 2));
  // Rounding up can overshoot; trim the longest notes until the motif fits its bars.
  let sum = out.reduce((a, b) => a + b, 0);
  while (sum > maxBeats) {
    const i = out.indexOf(Math.max(...out));
    if (out[i] <= 0.5) break;
    out[i] -= 0.5;
    sum -= 0.5;
  }
  return out;
}

function sample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const step = items.length / max;
  return Array.from({ length: max }, (_, i) => items[Math.floor(i * step)]);
}

export function arrangeHeartbeat(all: HeartbeatInput[], day: string): HeartbeatArrangement {
  const eligible = all
    .filter((s) => berlinDay(s.createdAt) === day)
    .sort((a, b) => (a.createdAt === b.createdAt ? a.id.localeCompare(b.id) : a.createdAt.localeCompare(b.createdAt)));
  const chosen = sample(eligible, HEARTBEAT_MAX_MOTIFS);

  // Group by soundscape so neighbouring motifs share a timbre, keeping first-appearance order.
  const groups = new Map<string, HeartbeatInput[]>();
  for (const s of chosen) {
    const g = groups.get(s.dna.profileId) ?? [];
    g.push(s);
    groups.set(s.dna.profileId, g);
  }
  const ordered = [...groups.values()].flat();
  const span = BARS_PER_MOTIF * BEATS_PER_BAR;

  if (ordered.length === 0) {
    return {
      day,
      bpm: HEARTBEAT_BPM,
      totalBeats: span,
      segments: [{ sparkId: 'base', profileId: 'default', startBeat: 0, ...BASE_MOTIF, isDemo: false }],
      eligibleCount: 0,
      includedCount: 0,
      usesDemo: false,
      isPreview: true,
    };
  }

  const segments = ordered.map((s, i) => ({
    sparkId: s.id,
    profileId: s.dna.profileId,
    startBeat: i * span,
    motif: s.dna.motif,
    durations: fitDurations(s.dna.durations, span),
    isDemo: s.isDemo,
  }));
  return {
    day,
    bpm: HEARTBEAT_BPM,
    totalBeats: segments.length * span,
    segments,
    eligibleCount: eligible.length,
    includedCount: segments.length,
    usesDemo: segments.some((s) => s.isDemo),
    isPreview: false,
  };
}
