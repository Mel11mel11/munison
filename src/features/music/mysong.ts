import type { HappinessDNA } from './dna';
import { hashString } from './dna';

// A personal song that grows with every kind contribution. Every kind of contribution counts the
// same, so people who cannot go out (or prefer not to) grow their song just as well with a message.
export const MY_SONG_BPM = 96;
const PHRASE_BEATS = 8;
const MAX_PHRASES = 12;

export type LayerId = 'bass' | 'rhythm' | 'guitar' | 'melody' | 'echoes' | 'sparkles';

// The band joins one instrument at a time. Every layer is built from the person's own Sparks,
// so even the first bass line already plays their notes.
export const LAYERS: { id: LayerId; at: number; label: string; hint: string }[] = [
  { id: 'bass', at: 1, label: 'Bass', hint: 'Your Sparks’ notes, low and warm, as a groove.' },
  { id: 'rhythm', at: 3, label: 'Rhythm', hint: 'A beat joins your bass line.' },
  { id: 'guitar', at: 5, label: 'Guitar', hint: 'Strummed chords carry the song.' },
  { id: 'melody', at: 8, label: 'Melody', hint: 'Your Sparks’ melodies take the lead.' },
  { id: 'echoes', at: 12, label: 'Echoes', hint: 'Melodies people sent you answer your own.' },
  { id: 'sparkles', at: 18, label: 'Sparkles', hint: 'Every SmileBack adds a little shimmer.' },
];

export interface MySongInput {
  sparks: { id: string; createdAt: string; dna: HappinessDNA; text: string }[]; // own, public or private
  receivedGifts: { dna: HappinessDNA }[];
  smileBacks: number;
  missionsCompleted: number;
}

export interface MySongPhrase {
  startBeat: number;
  motif: number[];
  durations: number[];
  profileId: string;
}

export interface MySong {
  points: number;
  level: number; // number of unlocked layers, 0..6
  layers: Record<LayerId, boolean>;
  next: (typeof LAYERS)[number] | null;
  progressToNext: number; // 0..1
  homeProfileId: string;
  phrases: MySongPhrase[];
  echoes: MySongPhrase[];
  sparkleBeats: number[];
  totalBeats: number;
  bpm: number;
}

function fit(durations: number[]): number[] {
  const total = durations.reduce((a, b) => a + b, 0);
  if (total <= PHRASE_BEATS) return durations;
  const k = PHRASE_BEATS / total;
  return durations.map((d) => Math.max(0.5, Math.floor(d * k * 2) / 2));
}

export function songPoints(i: Pick<MySongInput, 'sparks' | 'receivedGifts' | 'smileBacks' | 'missionsCompleted'>): number {
  return i.sparks.length + i.receivedGifts.length + i.smileBacks + i.missionsCompleted;
}

export function composeMySong(input: MySongInput): MySong {
  const points = songPoints(input);
  const layers = Object.fromEntries(LAYERS.map((l) => [l.id, points >= l.at])) as Record<LayerId, boolean>;
  const level = LAYERS.filter((l) => points >= l.at).length;
  const next = LAYERS.find((l) => points < l.at) ?? null;
  const prevAt = level ? LAYERS[level - 1].at : 0;
  const progressToNext = next ? (points - prevAt) / (next.at - prevAt) : 1;

  // The soundscape you contribute in most often becomes the colour of your song.
  const counts = new Map<string, number>();
  for (const s of input.sparks) counts.set(s.dna.profileId, (counts.get(s.dna.profileId) ?? 0) + 1);
  const homeProfileId = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? 'default';

  // Oldest first, so the song reads like your story; the latest phrases are kept when it gets long.
  const own = [...input.sparks].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)).slice(-MAX_PHRASES);
  const source = own.length ? own.map((s) => s.dna) : input.receivedGifts.slice(0, 1).map((g) => g.dna);
  const phrases: MySongPhrase[] = source.map((dna, i) => ({ startBeat: i * PHRASE_BEATS, motif: dna.motif, durations: fit(dna.durations), profileId: dna.profileId }));
  const totalBeats = Math.max(PHRASE_BEATS, phrases.length * PHRASE_BEATS);

  // Gifts you received answer your phrases one beat later, an octave up, in turn.
  const echoes: MySongPhrase[] = layers.echoes
    ? input.receivedGifts.slice(0, phrases.length).map((g, i) => ({ startBeat: i * PHRASE_BEATS + 4, motif: g.dna.motif.slice(0, 4), durations: fit(g.dna.durations.slice(0, 4)), profileId: 'altstadt' }))
    : [];

  // SmileBacks land as small shimmers on stable, person-specific beats.
  const seed = hashString(own.map((s) => s.id).join(',') || 'empty');
  const sparkleBeats = layers.sparkles ? Array.from({ length: Math.min(input.smileBacks, 16) }, (_, i) => ((seed >>> (i % 24)) + i * 5) % totalBeats) : [];

  return { points, level, layers, next, progressToNext, homeProfileId, phrases, echoes, sparkleBeats, totalBeats, bpm: MY_SONG_BPM };
}
