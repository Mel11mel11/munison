export const ALGORITHM_VERSION = 1;

// C major pentatonic; every index maps into this so any two motifs stay consonant together.
export const PENTATONIC = [0, 2, 4, 7, 9];
export const MAX_INDEX = 9; // two octaves of pentatonic steps above C4
const DURATION_PALETTE = [0.5, 1, 1, 1.5, 2];

export type Category =
  | 'kindness'
  | 'gratitude'
  | 'discovery'
  | 'community'
  | 'environment'
  | 'creativity'
  | 'self-care';

export type Emotion = 'joyful' | 'calm' | 'grateful' | 'hopeful' | 'playful';

export interface HappinessDNA {
  algorithmVersion: number;
  seed: number;
  scale: 'C-major-pentatonic';
  motif: number[]; // pentatonic step indices, 0 = C4
  durations: number[]; // beats
  profileId: string;
  category: Category;
  emotion: Emotion | null;
  parentId: string | null;
  rootId: string;
  generation: number;
}

export function hashString(input: string): number {
  // FNV-1a 32-bit: stable across runtimes, which is all the seed needs.
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Category shapes contour (step sizes) and rhythm, never the scale.
const CATEGORY_SHAPE: Record<Category, { steps: number[]; durations: number[] }> = {
  kindness: { steps: [-1, 1, 1, 0, -1], durations: [1, 1, 0.5, 1.5] },
  gratitude: { steps: [1, 1, -1, 0, 2], durations: [1, 1.5, 0.5, 2] },
  discovery: { steps: [2, -1, 2, -2, 3], durations: [0.5, 0.5, 1, 1] },
  community: { steps: [1, -1, 1, 1, -1], durations: [1, 1, 1, 1] },
  environment: { steps: [-1, 1, 2, -1, 0], durations: [1.5, 0.5, 2, 1] },
  creativity: { steps: [3, -2, 1, -1, 2], durations: [0.5, 1, 0.5, 1.5] },
  'self-care': { steps: [0, -1, 1, 0, -1], durations: [2, 1, 1.5, 2] },
};

const pick = <T,>(rng: () => number, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const clamp = (v: number) => Math.max(0, Math.min(MAX_INDEX, v));

function walk(rng: () => number, start: number, count: number, category: Category): number[] {
  const shape = CATEGORY_SHAPE[category];
  const notes: number[] = [];
  let cur = start;
  for (let i = 0; i < count; i++) {
    const step = rng() < 0.7 ? pick(rng, shape.steps) : pick(rng, [-2, -1, 1, 2]);
    cur = clamp(cur + step);
    notes.push(cur);
  }
  return notes;
}

function rhythm(rng: () => number, count: number, category: Category): number[] {
  const shape = CATEGORY_SHAPE[category];
  return Array.from({ length: count }, () => (rng() < 0.65 ? pick(rng, shape.durations) : pick(rng, DURATION_PALETTE)));
}

// End on a C (index 0 or 5) held a little longer, so motifs sound finished.
function resolve(motif: number[], durations: number[]): void {
  const last = motif[motif.length - 1];
  motif[motif.length - 1] = last >= 3 ? 5 : 0;
  durations[durations.length - 1] = Math.max(durations[durations.length - 1], 1.5);
}

export interface DnaInput {
  sparkId: string;
  category: Category;
  emotion?: Emotion | null;
  profileId: string;
  parent?: HappinessDNA & { id: string };
}

export function generateDNA(input: DnaInput): HappinessDNA {
  const seed = hashString(`${input.sparkId}:v${ALGORITHM_VERSION}`);
  const rng = mulberry32(seed);
  const { parent } = input;

  if (!parent) {
    const length = 4 + Math.floor(rng() * 5); // 4–8
    const start = pick(rng, [0, 2, 3, 5]);
    const motif = [start, ...walk(rng, start, length - 1, input.category)];
    const durations = rhythm(rng, length, input.category);
    resolve(motif, durations);
    return {
      algorithmVersion: ALGORITHM_VERSION,
      seed,
      scale: 'C-major-pentatonic',
      motif,
      durations,
      profileId: input.profileId,
      category: input.category,
      emotion: input.emotion ?? null,
      parentId: null,
      rootId: input.sparkId,
      generation: 0,
    };
  }

  // Child keeps the parent's opening (pitches and rhythm) so ancestry stays audible.
  const keep = Math.min(parent.motif.length - 1, 3 + Math.floor(rng() * 2)); // 3–4
  const added = 1 + Math.floor(rng() * 3); // 1–3
  const prefix = parent.motif.slice(0, keep);
  const tail = walk(rng, prefix[prefix.length - 1], added, input.category);
  const motif = [...prefix, ...tail];
  const durations = [...parent.durations.slice(0, keep), ...rhythm(rng, added, input.category)];
  resolve(motif, durations);
  return {
    algorithmVersion: ALGORITHM_VERSION,
    seed,
    scale: 'C-major-pentatonic',
    motif,
    durations,
    profileId: input.profileId,
    category: input.category,
    emotion: input.emotion ?? null,
    parentId: parent.id,
    rootId: parent.rootId,
    generation: parent.generation + 1,
  };
}

export function indexToMidi(index: number, octaveShift = 0): number {
  const octave = Math.floor(index / PENTATONIC.length);
  return 60 + 12 * (octave + octaveShift) + PENTATONIC[index % PENTATONIC.length];
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function midiToName(midi: number): string {
  return `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

export function motifNames(dna: Pick<HappinessDNA, 'motif'>): string[] {
  return dna.motif.map((i) => midiToName(indexToMidi(i)));
}
