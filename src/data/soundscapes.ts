// Creative design choices, not official or scientific neighbourhood identities.
export type LeadVoice = 'saw' | 'bell' | 'piano' | 'epiano' | 'flute' | 'harp' | 'brightkeys' | 'softkeys' | 'guitar' | 'marimba';

export interface SoundProfile {
  id: string;
  name: string;
  style: string;
  bpm: number;
  lead: LeadVoice;
  octave: number; // shift of the motif, in octaves
  bass: 'none' | 'synth' | 'walking' | 'soft';
  drums: 'none' | 'electro' | 'brush' | 'funk' | 'hand';
  pad: 'none' | 'strings' | 'ambient' | 'warm';
  swing: number; // 0..0.5 of an eighth
  reverb: number; // wet 0..1
  timbre: string;
  color: string;
  emoji: string;
}

export const SOUND_PROFILES: SoundProfile[] = [
  { id: 'olympiapark', name: 'Olympiapark', style: 'energetic sporty electronic', bpm: 128, lead: 'saw', octave: 0, bass: 'synth', drums: 'electro', pad: 'none', swing: 0, reverb: 0.15, timbre: 'synth bass, electronic percussion', color: '#679CBA', emoji: '⚡' },
  { id: 'altstadt', name: 'Altstadt / Marienplatz', style: 'historic orchestral', bpm: 90, lead: 'bell', octave: 0, bass: 'soft', drums: 'none', pad: 'strings', swing: 0, reverb: 0.45, timbre: 'bells, strings', color: '#DDA63D', emoji: '🔔' },
  { id: 'maxvorstadt', name: 'Maxvorstadt', style: 'minimal modern classical', bpm: 100, lead: 'piano', octave: 0, bass: 'none', drums: 'none', pad: 'strings', swing: 0, reverb: 0.35, timbre: 'piano, soft strings', color: '#9B80B6', emoji: '🎹' },
  { id: 'schwabing', name: 'Schwabing', style: 'bohemian jazz', bpm: 110, lead: 'epiano', octave: 0, bass: 'walking', drums: 'brush', pad: 'none', swing: 0.33, reverb: 0.2, timbre: 'keys, bass, sax-like synth', color: '#C47785', emoji: '🎷' },
  { id: 'englischer-garten', name: 'Englischer Garten', style: 'peaceful acoustic', bpm: 65, lead: 'flute', octave: 1, bass: 'none', drums: 'none', pad: 'warm', swing: 0, reverb: 0.4, timbre: 'flute-like synth, plucked strings', color: '#5E8C61', emoji: '🌳' },
  { id: 'isar', name: 'Isar', style: 'flowing ambient', bpm: 75, lead: 'harp', octave: 0, bass: 'none', drums: 'none', pad: 'ambient', swing: 0, reverb: 0.6, timbre: 'harp-like pluck, pads', color: '#4F8FA8', emoji: '🌊' },
  { id: 'glockenbach', name: 'Glockenbachviertel', style: 'indie pop / funk', bpm: 120, lead: 'brightkeys', octave: 0, bass: 'synth', drums: 'funk', pad: 'none', swing: 0.1, reverb: 0.15, timbre: 'bright keys, bass, percussion', color: '#E08A3C', emoji: '🪩' },
  { id: 'au-haidhausen', name: 'Au-Haidhausen', style: 'acoustic guitar', bpm: 92, lead: 'guitar', octave: 0, bass: 'soft', drums: 'none', pad: 'none', swing: 0.15, reverb: 0.3, timbre: 'plucked guitar', color: '#A0703F', emoji: '🎸' },
  { id: 'milbertshofen', name: 'Milbertshofen-Am Hart', style: 'percussive groove', bpm: 104, lead: 'marimba', octave: 0, bass: 'soft', drums: 'hand', pad: 'none', swing: 0.12, reverb: 0.2, timbre: 'marimba, hand percussion', color: '#B5654A', emoji: '🥁' },
  { id: 'default', name: 'Munich', style: 'warm melodic', bpm: 96, lead: 'softkeys', octave: 0, bass: 'soft', drums: 'none', pad: 'warm', swing: 0, reverb: 0.3, timbre: 'soft keys', color: '#294D40', emoji: '✨' },
];

export const PROFILE_BY_ID: Record<string, SoundProfile> = Object.fromEntries(SOUND_PROFILES.map((p) => [p.id, p]));

export function getProfile(id: string | null | undefined): SoundProfile {
  return (id && PROFILE_BY_ID[id]) || PROFILE_BY_ID.default;
}

// Official district code → profile. Districts not listed use the default profile.
export const DISTRICT_PROFILE: Record<string, string> = {
  '01': 'altstadt',
  '02': 'glockenbach',
  '03': 'maxvorstadt',
  '04': 'schwabing',
  '05': 'au-haidhausen',
  '11': 'milbertshofen',
  '12': 'schwabing',
};
