// Creative design choices, not official or scientific neighbourhood identities.
export type LeadVoice =
  | 'saw'
  | 'bell'
  | 'piano'
  | 'epiano'
  | 'flute'
  | 'harp'
  | 'brightkeys'
  | 'softkeys'
  | 'guitar'
  | 'marimba'
  | 'accordion'
  | 'kalimba'
  | 'steelpan'
  | 'musicbox'
  | 'clarinet'
  | 'vibes'
  | 'organ'
  | 'choir'
  | 'brass';
export type BassStyle = 'none' | 'synth' | 'walking' | 'soft' | 'pulse' | 'drone';
export type DrumStyle = 'none' | 'electro' | 'brush' | 'funk' | 'hand' | 'shaker' | 'march' | 'lofi' | 'waltz';

export interface SoundProfile {
  id: string;
  name: string;
  style: string;
  bpm: number;
  lead: LeadVoice;
  octave: number; // shift of the motif, in octaves
  bass: BassStyle;
  drums: DrumStyle;
  pad: 'none' | 'strings' | 'ambient' | 'warm';
  swing: number; // 0..0.5 of an eighth
  reverb: number; // wet 0..1
  timbre: string;
  color: string;
}

const p = (id: string, name: string, style: string, bpm: number, lead: LeadVoice, octave: number, bass: BassStyle, drums: DrumStyle, pad: SoundProfile['pad'], swing: number, reverb: number, timbre: string, color: string): SoundProfile => ({
  id, name, style, bpm, lead, octave, bass, drums, pad, swing, reverb, timbre, color,
});

export const SOUND_PROFILES: SoundProfile[] = [
  // Recognisable places
  p('olympiapark', 'Olympiapark', 'energetic sporty electronic', 128, 'saw', 0, 'synth', 'electro', 'none', 0, 0.15, 'synth bass, electronic percussion', '#679CBA'),
  p('altstadt', 'Altstadt / Marienplatz', 'historic orchestral', 90, 'bell', 0, 'soft', 'none', 'strings', 0, 0.45, 'bells, strings', '#DDA63D'),
  p('englischer-garten', 'Englischer Garten', 'peaceful acoustic', 65, 'flute', 1, 'none', 'none', 'warm', 0, 0.4, 'flute-like synth, plucked strings', '#5E8C61'),
  p('isar', 'Isar', 'flowing ambient', 75, 'harp', 0, 'none', 'none', 'ambient', 0, 0.6, 'harp-like pluck, pads', '#4F8FA8'),
  p('glockenbach', 'Glockenbachviertel', 'indie pop / funk', 120, 'brightkeys', 0, 'synth', 'funk', 'none', 0.1, 0.15, 'bright keys, bass, percussion', '#E08A3C'),
  // The 25 Stadtbezirke
  p('maxvorstadt', 'Maxvorstadt', 'minimal modern classical', 100, 'piano', 0, 'none', 'none', 'strings', 0, 0.35, 'piano, soft strings', '#9B80B6'),
  p('schwabing', 'Schwabing-West', 'bohemian jazz', 110, 'epiano', 0, 'walking', 'brush', 'none', 0.33, 0.2, 'keys, walking bass, brushes', '#C47785'),
  p('au-haidhausen', 'Au-Haidhausen', 'acoustic guitar', 92, 'guitar', 0, 'soft', 'none', 'none', 0.15, 0.3, 'plucked guitar', '#A0703F'),
  p('milbertshofen', 'Milbertshofen-Am Hart', 'percussive groove', 104, 'marimba', 0, 'soft', 'hand', 'none', 0.12, 0.2, 'marimba, hand percussion', '#B5654A'),
  p('sendling', 'Sendling', 'folk accordion waltz', 108, 'accordion', 0, 'soft', 'waltz', 'none', 0, 0.2, 'accordion, waltz beat', '#8C6D3F'),
  p('westpark', 'Sendling-Westpark', 'lo-fi park beats', 82, 'kalimba', 0, 'soft', 'lofi', 'warm', 0.2, 0.25, 'kalimba, lo-fi drums', '#6E9E7A'),
  p('westend', 'Schwanthalerhöhe', 'global steel-pan groove', 116, 'steelpan', 0, 'synth', 'hand', 'none', 0.1, 0.2, 'steel pan, hand drums', '#D06B4A'),
  p('nymphenburg', 'Neuhausen-Nymphenburg', 'baroque music box', 84, 'musicbox', 1, 'none', 'none', 'strings', 0, 0.45, 'music box, strings', '#B9A06A'),
  p('moosach', 'Moosach', 'clarinet swing', 118, 'clarinet', 0, 'walking', 'brush', 'none', 0.3, 0.2, 'clarinet, walking bass', '#7C8DB5'),
  p('freimann', 'Schwabing-Freimann', 'soul organ', 112, 'organ', 0, 'pulse', 'funk', 'none', 0.15, 0.2, 'organ, funk drums', '#A65A8C'),
  p('bogenhausen', 'Bogenhausen', 'cocktail vibraphone', 88, 'vibes', 0, 'soft', 'none', 'warm', 0.2, 0.35, 'vibraphone, warm pad', '#5C8FA3'),
  p('berg-am-laim', 'Berg am Laim', 'choir hymn', 70, 'choir', 0, 'drone', 'none', 'ambient', 0, 0.55, 'choir, drone', '#8A7FB8'),
  p('trudering', 'Trudering-Riem', 'airy flute and shaker', 104, 'flute', 0, 'pulse', 'shaker', 'none', 0, 0.25, 'flute, shaker', '#6FAE9A'),
  p('perlach', 'Ramersdorf-Perlach', 'boom-bap keys', 90, 'epiano', 0, 'synth', 'lofi', 'none', 0.25, 0.15, 'electric piano, boom-bap', '#C2864E'),
  p('obergiesing', 'Obergiesing-Fasangarten', 'stadium brass march', 120, 'brass', 0, 'soft', 'march', 'none', 0, 0.2, 'brass, snare march', '#B04A4A'),
  p('untergiesing', 'Untergiesing-Harlaching', 'riverbank folk pluck', 96, 'guitar', 1, 'soft', 'shaker', 'none', 0.1, 0.3, 'high guitar, shaker', '#7FA05A'),
  p('solln', 'Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln', 'forest kalimba ambient', 72, 'kalimba', 0, 'drone', 'none', 'ambient', 0, 0.5, 'kalimba, drone', '#4E7D5B'),
  p('hadern', 'Hadern', 'bright harp pop', 98, 'harp', 0, 'soft', 'shaker', 'warm', 0, 0.3, 'harp, shaker', '#5FA0B5'),
  p('pasing', 'Pasing-Obermenzing', 'classic piano trio', 104, 'piano', 0, 'walking', 'brush', 'none', 0.3, 0.2, 'piano, bass, brushes', '#94709E'),
  p('aubing', 'Aubing-Lochhausen-Langwied-Freiham', 'new-town synth pop', 124, 'brightkeys', 0, 'pulse', 'electro', 'none', 0, 0.15, 'bright synth, electro beat', '#E0A23C'),
  p('allach', 'Allach-Untermenzing', 'minimal marimba', 112, 'marimba', 1, 'pulse', 'none', 'warm', 0, 0.3, 'high marimba, pulse bass', '#B8794A'),
  p('hasenbergl', 'Feldmoching-Hasenbergl', 'fast synth grime', 132, 'saw', 0, 'synth', 'funk', 'none', 0.1, 0.1, 'saw lead, synth bass', '#5B6FB0'),
  p('laim', 'Laim', 'jazzy vibes', 112, 'vibes', 0, 'walking', 'brush', 'none', 0.3, 0.2, 'vibraphone, walking bass', '#4D9C9C'),
  // The seven surrounding Landkreise
  p('lk-09184', 'Landkreis München', 'science-park techno kalimba', 120, 'kalimba', 0, 'synth', 'electro', 'none', 0, 0.15, 'kalimba, electro beat', '#3F8C8C'),
  p('lk-09178', 'Landkreis Freising', 'cathedral choir waltz', 96, 'choir', 0, 'soft', 'waltz', 'strings', 0, 0.45, 'choir, strings, waltz', '#9A6FAF'),
  p('lk-09174', 'Landkreis Dachau', 'impressionist piano', 66, 'piano', 1, 'none', 'none', 'ambient', 0, 0.5, 'high piano, ambient pad', '#C08A5A'),
  p('lk-09175', 'Landkreis Ebersberg', 'forest flute', 62, 'flute', 1, 'drone', 'none', 'ambient', 0, 0.5, 'flute, drone', '#4F8A5A'),
  p('lk-09177', 'Landkreis Erding', 'jet-stream synth', 100, 'saw', 1, 'pulse', 'shaker', 'ambient', 0, 0.3, 'high synth, shaker', '#5A8FC0'),
  p('lk-09179', 'Landkreis Fürstenfeldbruck', 'abbey organ', 76, 'organ', 0, 'drone', 'none', 'strings', 0, 0.5, 'organ, strings', '#8A6A4A'),
  p('lk-09188', 'Landkreis Starnberg', 'lakeside harp', 70, 'harp', 1, 'none', 'none', 'warm', 0, 0.55, 'high harp, warm pad', '#4A9AB0'),
  p('default', 'Munich', 'warm melodic', 96, 'softkeys', 0, 'soft', 'none', 'warm', 0, 0.3, 'soft keys', '#294D40'),
];

export const PROFILE_BY_ID: Record<string, SoundProfile> = Object.fromEntries(SOUND_PROFILES.map((x) => [x.id, x]));

export function getProfile(id: string | null | undefined): SoundProfile {
  return (id && PROFILE_BY_ID[id]) || PROFILE_BY_ID.default;
}

// Every Stadtbezirk and Landkreis has its own soundscape. Landmarks inside them override it.
export const DISTRICT_PROFILE: Record<string, string> = {
  '01': 'altstadt',
  '02': 'glockenbach',
  '03': 'maxvorstadt',
  '04': 'schwabing',
  '05': 'au-haidhausen',
  '06': 'sendling',
  '07': 'westpark',
  '08': 'westend',
  '09': 'nymphenburg',
  '10': 'moosach',
  '11': 'milbertshofen',
  '12': 'freimann',
  '13': 'bogenhausen',
  '14': 'berg-am-laim',
  '15': 'trudering',
  '16': 'perlach',
  '17': 'obergiesing',
  '18': 'untergiesing',
  '19': 'solln',
  '20': 'hadern',
  '21': 'pasing',
  '22': 'aubing',
  '23': 'allach',
  '24': 'hasenbergl',
  '25': 'laim',
  LK09184: 'lk-09184',
  LK09178: 'lk-09178',
  LK09174: 'lk-09174',
  LK09175: 'lk-09175',
  LK09177: 'lk-09177',
  LK09179: 'lk-09179',
  LK09188: 'lk-09188',
};
