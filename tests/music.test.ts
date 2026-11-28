import { describe, expect, it } from 'vitest';
import { generateDNA, indexToMidi, motifNames, MAX_INDEX } from '../src/features/music/dna';
import { arrangeHeartbeat, berlinDay, HEARTBEAT_MAX_MOTIFS } from '../src/features/music/heartbeat';
import { SOUND_PROFILES } from '../src/data/soundscapes';

const ID = '3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b';

describe('Happiness DNA', () => {
  it('is deterministic for the same spark id and algorithm version', () => {
    const a = generateDNA({ sparkId: ID, category: 'kindness', profileId: 'olympiapark' });
    const b = generateDNA({ sparkId: ID, category: 'kindness', profileId: 'olympiapark' });
    expect(a).toEqual(b);
  });

  it('differs between sparks', () => {
    const motifs = new Set(Array.from({ length: 30 }, (_, i) => generateDNA({ sparkId: `spark-${i}`, category: 'discovery', profileId: 'default' }).motif.join(',')));
    expect(motifs.size).toBeGreaterThan(20);
  });

  it('stays within 4–8 notes, the pentatonic range, and ends on C', () => {
    for (let i = 0; i < 200; i++) {
      const d = generateDNA({ sparkId: `s${i}`, category: (['kindness', 'creativity', 'self-care'] as const)[i % 3], profileId: 'default' });
      expect(d.motif.length).toBeGreaterThanOrEqual(4);
      expect(d.motif.length).toBeLessThanOrEqual(8);
      expect(d.durations).toHaveLength(d.motif.length);
      expect(d.motif.every((n) => n >= 0 && n <= MAX_INDEX)).toBe(true);
      expect([0, 5]).toContain(d.motif.at(-1));
      expect(d.generation).toBe(0);
      expect(d.rootId).toBe(`s${i}`);
    }
  });

  it('child keeps the parent opening (pitches and rhythm) and its own profile', () => {
    for (let i = 0; i < 100; i++) {
      const parent = { ...generateDNA({ sparkId: `p${i}`, category: 'kindness', profileId: 'olympiapark' }), id: `p${i}` };
      const child = generateDNA({ sparkId: `c${i}`, category: 'gratitude', profileId: 'schwabing', parent });
      const keep = Math.min(parent.motif.length - 1, 3);
      expect(child.motif.slice(0, keep)).toEqual(parent.motif.slice(0, keep));
      expect(child.durations.slice(0, keep)).toEqual(parent.durations.slice(0, keep));
      expect(child.motif.length - keep).toBeGreaterThanOrEqual(1);
      expect(child.profileId).toBe('schwabing');
      expect(child.parentId).toBe(`p${i}`);
      expect(child.rootId).toBe(`p${i}`);
      expect(child.generation).toBe(1);
    }
  });

  it('grandchildren keep the root and increase generation', () => {
    const root = { ...generateDNA({ sparkId: 'r', category: 'kindness', profileId: 'default' }), id: 'r' };
    const child = { ...generateDNA({ sparkId: 'c', category: 'kindness', profileId: 'isar', parent: root }), id: 'c' };
    const grand = generateDNA({ sparkId: 'g', category: 'kindness', profileId: 'altstadt', parent: child });
    expect(grand.rootId).toBe('r');
    expect(grand.generation).toBe(2);
    expect(grand.motif.slice(0, 3)).toEqual(root.motif.slice(0, 3));
  });

  it('maps indices to C major pentatonic notes', () => {
    expect(motifNames({ motif: [0, 1, 2, 3, 4, 5] })).toEqual(['C4', 'D4', 'E4', 'G4', 'A4', 'C5']);
    expect(indexToMidi(0, 1)).toBe(72);
  });
});

describe('sound profiles', () => {
  it('have unique ids and audibly different settings', () => {
    expect(new Set(SOUND_PROFILES.map((p) => p.id)).size).toBe(SOUND_PROFILES.length);
    const olymp = SOUND_PROFILES.find((p) => p.id === 'olympiapark')!;
    const schwab = SOUND_PROFILES.find((p) => p.id === 'schwabing')!;
    expect([olymp.lead, olymp.bpm, olymp.drums]).not.toEqual([schwab.lead, schwab.bpm, schwab.drums]);
  });
});

describe('City Heartbeat', () => {
  const mk = (id: string, createdAt: string, profileId = 'default', isDemo = false) => ({ id, createdAt, isDemo, dna: generateDNA({ sparkId: id, category: 'kindness', profileId }) });

  it('uses the Europe/Berlin day boundary', () => {
    // 23:30 UTC on 28 Nov is already 29 Nov in Berlin (UTC+1 in winter).
    expect(berlinDay('2026-11-28T23:30:00Z')).toBe('2026-11-29');
    expect(berlinDay('2026-11-28T22:59:00Z')).toBe('2026-11-28');
    // Summer time (UTC+2).
    expect(berlinDay('2026-07-01T22:30:00Z')).toBe('2026-07-02');
  });

  it('includes only that day, deterministic order, grouped by profile', () => {
    const items = [mk('b', '2026-11-28T10:00:00Z', 'isar'), mk('a', '2026-11-28T09:00:00Z', 'olympiapark'), mk('c', '2026-11-28T11:00:00Z', 'olympiapark'), mk('x', '2026-11-27T10:00:00Z')];
    const arr = arrangeHeartbeat(items, '2026-11-28');
    expect(arr.eligibleCount).toBe(3);
    expect(arr.segments.map((s) => s.sparkId)).toEqual(['a', 'c', 'b']);
    expect(arrangeHeartbeat([...items].reverse(), '2026-11-28')).toEqual(arr);
    expect(arr.segments.every((s) => s.durations.reduce((x, y) => x + y, 0) <= 8)).toBe(true);
  });

  it('caps the sample and flags demo content', () => {
    const items = Array.from({ length: 40 }, (_, i) => mk(`s${i}`, `2026-11-28T${String(8 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 10).padStart(2, '0')}:00Z`, 'default', i === 0));
    const arr = arrangeHeartbeat(items, '2026-11-28');
    expect(arr.includedCount).toBe(HEARTBEAT_MAX_MOTIFS);
    expect(arr.eligibleCount).toBe(40);
    expect(arr.usesDemo).toBe(true);
  });

  it('falls back to a labelled preview on an empty day', () => {
    const arr = arrangeHeartbeat([], '2026-11-28');
    expect(arr.isPreview).toBe(true);
    expect(arr.includedCount).toBe(0);
  });
});
