import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { DISTRICTS, LANDKREISE, districtAt, resolveProfile, setDistrictGeometry, setLandkreisGeometry, TOWNS } from '../src/lib/geo/places';
import { DISTRICT_PROFILE, PROFILE_BY_ID, SOUND_PROFILES } from '../src/data/soundscapes';
import { composeMySong, LAYERS } from '../src/features/music/mysong';
import { generateDNA } from '../src/features/music/dna';

beforeAll(() => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), 'utf8')).features;
  setDistrictGeometry(read('districts.geojson'));
  setLandkreisGeometry(read('landkreise.geojson'));
});

describe('Landkreise and towns', () => {
  it('finds the Landkreis outside the city and keeps city districts first', () => {
    expect(districtAt([48.2514, 11.651])?.code).toBe('LK09184'); // Garching
    expect(districtAt([48.4008, 11.744])?.code).toBe('LK09178'); // Freising
    expect(districtAt([48.2595, 11.4347])?.code).toBe('LK09174'); // Dachau
    expect(districtAt([47.9987, 11.3411])?.code).toBe('LK09188'); // Starnberg
    expect(districtAt([48.1374, 11.5755])?.code).toBe('01'); // Marienplatz stays in the city
  });

  it('every town lies inside its own Landkreis and plays its sound', () => {
    for (const t of TOWNS) {
      expect(districtAt(t.center)?.code, t.name).toBe(t.landkreis);
      expect(resolveProfile({ landmarkId: t.id })).toMatchObject({ profileId: `lk-${t.landkreis.slice(2)}`, districtCode: t.landkreis });
    }
  });

  it('Landkreis centres are inside their Landkreis', () => {
    for (const lk of LANDKREISE) expect(districtAt(lk.center)?.code, lk.name).toBe(lk.code);
  });
});

describe('soundscapes', () => {
  it('give every Stadtbezirk and Landkreis its own existing profile', () => {
    const areas = [...DISTRICTS, ...LANDKREISE];
    const ids = areas.map((a) => DISTRICT_PROFILE[a.code]);
    expect(ids.every((id) => id && PROFILE_BY_ID[id])).toBe(true);
    expect(new Set(ids).size).toBe(areas.length);
  });

  it('are audibly distinct: no two profiles share lead, rhythm, bass, pad, tempo and octave', () => {
    const keys = SOUND_PROFILES.map((p) => [p.lead, p.drums, p.bass, p.pad, p.bpm, p.octave].join('|'));
    expect(new Set(keys).size).toBe(SOUND_PROFILES.length);
  });
});

describe('My Song', () => {
  const spark = (i: number, profileId = 'schwabing') => ({ id: `s${i}`, createdAt: `2026-11-2${i % 9}T10:00:00Z`, text: 'x', dna: generateDNA({ sparkId: `s${i}`, category: 'kindness', profileId }) });
  const empty = { sparks: [], receivedGifts: [], smileBacks: 0, missionsCompleted: 0 };

  it('lets the kind of good you do most choose the opening instrument', () => {
    const kinds = (k: string, n: number) => Array.from({ length: n }, (_, i) => ({ ...spark(i), id: `${k}${i}`, kind: k }));
    const helper = composeMySong({ ...empty, sparks: kinds('helped', 2) });
    expect(helper.order.slice(0, 4).map((l) => l.id)).toEqual(['rhythm', 'bass', 'guitar', 'melody']);
    expect(helper.layers).toMatchObject({ rhythm: true, bass: false });
    expect(composeMySong({ ...empty, sparks: kinds('gratitude', 1) }).order[0].id).toBe('melody');
    expect(composeMySong({ ...empty, sparks: [...kinds('moment', 2), ...kinds('helped', 1)] }).order[0].id).toBe('guitar');
    expect(composeMySong({ ...empty, sparks: [...kinds('moment', 1), ...kinds('helped', 1)] }).order[0].id).toBe('bass');
  });

  it('starts empty and unlocks layers as kind contributions add up', () => {
    expect(composeMySong(empty)).toMatchObject({ level: 0, points: 0, next: { id: 'bass' } });
    expect(composeMySong({ ...empty, sparks: [spark(1)] }).layers).toMatchObject({ bass: true, rhythm: false, guitar: false, melody: false });
    const song = composeMySong({ ...empty, sparks: [spark(1), spark(2)], missionsCompleted: 1 });
    expect(song.level).toBe(2);
    expect(song.next?.id).toBe('guitar');
    expect(composeMySong({ ...empty, sparks: Array.from({ length: 8 }, (_, i) => spark(i)) }).layers).toMatchObject({ guitar: true, melody: true, echoes: false });
  });

  it('counts a received gift or a SmileBack the same as an act outside', () => {
    const outside = composeMySong({ ...empty, sparks: [spark(1), spark(2), spark(3)] });
    const fromHome = composeMySong({ ...empty, sparks: [spark(1)], receivedGifts: [{ dna: spark(9).dna }], smileBacks: 1 });
    expect(fromHome.points).toBe(outside.points);
    expect(fromHome.level).toBe(outside.level);
  });

  it('is deterministic, personal and keeps every phrase within its bars', () => {
    const a = composeMySong({ ...empty, sparks: [spark(1), spark(2), spark(3)], smileBacks: 20 });
    expect(composeMySong({ ...empty, sparks: [spark(3), spark(1), spark(2)], smileBacks: 20 })).toEqual(a);
    const b = composeMySong({ ...empty, sparks: [spark(4), spark(5), spark(6)], smileBacks: 20 });
    expect(b.phrases.map((p) => p.motif.join())).not.toEqual(a.phrases.map((p) => p.motif.join()));
    expect(a.phrases.every((p) => p.durations.reduce((x, y) => x + y, 0) <= 8)).toBe(true);
  });

  it('takes its colour from the soundscape you contribute in most and unlocks all layers at the top', () => {
    const song = composeMySong({ ...empty, sparks: [spark(1, 'isar'), spark(2, 'isar'), spark(3, 'laim')], receivedGifts: Array.from({ length: 10 }, (_, i) => ({ dna: spark(20 + i).dna })), smileBacks: 6 });
    expect(song.homeProfileId).toBe('isar');
    expect(song.level).toBe(LAYERS.length);
    expect(song.echoes.length).toBeGreaterThan(0);
    expect(song.sparkleBeats.length).toBe(6);
    expect(song.next).toBeNull();
  });
});
