import type * as ToneNS from 'tone';
import { getProfile, type SoundProfile } from '../../data/soundscapes';
import { indexToMidi, type Emotion } from './dna';
import type { HeartbeatArrangement } from './heartbeat';
import type { MySong } from './mysong';

type Tone = typeof ToneNS;

export interface PlayableMotif {
  motif: number[];
  durations: number[];
  emotion?: Emotion | null;
}

export type PlayerState = { status: 'idle' } | { status: 'loading'; key: string } | { status: 'playing'; key: string } | { status: 'blocked'; message: string };

let state: PlayerState = { status: 'idle' };
const listeners = new Set<(s: PlayerState) => void>();
function setState(s: PlayerState) {
  state = s;
  listeners.forEach((l) => l(s));
}
export function getPlayerState() {
  return state;
}
export function subscribePlayer(l: (s: PlayerState) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

let tonePromise: Promise<Tone> | null = null;
let master: ToneNS.Volume | null = null;
let disposables: { dispose(): unknown }[] = [];
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let volume = 0.8;
let muted = false;

async function loadTone(): Promise<Tone> {
  tonePromise ??= import('tone');
  return tonePromise;
}

export function setVolume(v: number) {
  volume = v;
  if (master) master.volume.value = toDb();
}
export function setMuted(m: boolean) {
  muted = m;
  if (master) master.mute = m;
}
export function getVolume() {
  return { volume, muted };
}
const toDb = () => (volume <= 0.001 ? -Infinity : 20 * Math.log10(volume));

function midiFreq(T: Tone, midi: number) {
  return T.Frequency(midi, 'midi').toFrequency();
}

type Voice = { trigger(freq: number, dur: number, time: number, vel: number): void; node: ToneNS.ToneAudioNode };

function makeLead(T: Tone, p: SoundProfile, out: ToneNS.ToneAudioNode): Voice {
  const mono = (node: ToneNS.Synth | ToneNS.FMSynth | ToneNS.MonoSynth | ToneNS.AMSynth): Voice => {
    node.connect(out);
    return { node, trigger: (f, d, t, v) => node.triggerAttackRelease(f, d, t, v) };
  };
  switch (p.lead) {
    case 'saw':
      return mono(new T.MonoSynth({ oscillator: { type: 'sawtooth' }, filter: { Q: 4, type: 'lowpass' }, filterEnvelope: { attack: 0.005, decay: 0.15, sustain: 0.3, baseFrequency: 400, octaves: 3 }, envelope: { attack: 0.005, decay: 0.1, sustain: 0.6, release: 0.1 }, volume: -10 }));
    case 'bell':
      return mono(new T.FMSynth({ harmonicity: 3.01, modulationIndex: 12, envelope: { attack: 0.001, decay: 1.4, sustain: 0, release: 1.2 }, modulationEnvelope: { attack: 0.001, decay: 0.6, sustain: 0, release: 0.5 }, volume: -8 }));
    case 'piano':
      return mono(new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.004, decay: 0.9, sustain: 0.08, release: 1.0 }, volume: -4 }));
    case 'epiano':
      return mono(new T.FMSynth({ harmonicity: 1, modulationIndex: 3.5, oscillator: { type: 'sine' }, envelope: { attack: 0.003, decay: 1.1, sustain: 0.25, release: 0.6 }, volume: -6 }));
    case 'flute': {
      const vib = new T.Vibrato(5, 0.12).connect(out);
      const s = new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.09, decay: 0.2, sustain: 0.8, release: 0.5 }, volume: -5 }).connect(vib);
      disposables.push(vib);
      return { node: s, trigger: (f, d, t, v) => s.triggerAttackRelease(f, d, t, v) };
    }
    case 'harp':
    case 'guitar': {
      const s = new T.PluckSynth({ attackNoise: p.lead === 'harp' ? 0.6 : 1.4, dampening: p.lead === 'harp' ? 5200 : 2600, resonance: p.lead === 'harp' ? 0.97 : 0.92, volume: p.lead === 'harp' ? 2 : 0 }).connect(out);
      return { node: s, trigger: (f, d, t) => s.triggerAttackRelease(f, d, t) };
    }
    case 'brightkeys':
      return mono(new T.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.002, decay: 0.25, sustain: 0.2, release: 0.15 }, volume: -14 }));
    case 'marimba':
      return mono(new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.2 }, volume: -2 }));
    case 'accordion': {
      const vib = new T.Vibrato(6, 0.08).connect(out);
      const lp = new T.Filter(2200, 'lowpass').connect(vib);
      disposables.push(vib, lp);
      const s = new T.Synth({ oscillator: { type: 'fatsawtooth', count: 2, spread: 12 }, envelope: { attack: 0.04, decay: 0.2, sustain: 0.7, release: 0.25 }, volume: -16 }).connect(lp);
      return { node: s, trigger: (f, d, t, v) => s.triggerAttackRelease(f, d, t, v) };
    }
    case 'kalimba':
      return mono(new T.FMSynth({ harmonicity: 8, modulationIndex: 2, envelope: { attack: 0.001, decay: 0.6, sustain: 0, release: 0.4 }, modulationEnvelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.1 }, volume: -4 }));
    case 'steelpan':
      return mono(new T.FMSynth({ harmonicity: 1.5, modulationIndex: 6, envelope: { attack: 0.002, decay: 0.7, sustain: 0.05, release: 0.5 }, modulationEnvelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.2 }, volume: -8 }));
    case 'musicbox':
      return mono(new T.FMSynth({ harmonicity: 5, modulationIndex: 1.5, envelope: { attack: 0.001, decay: 0.9, sustain: 0, release: 0.8 }, modulationEnvelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.2 }, volume: -6 }));
    case 'clarinet': {
      const lp = new T.Filter(1500, 'lowpass').connect(out);
      disposables.push(lp);
      const s = new T.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.05, decay: 0.1, sustain: 0.8, release: 0.2 }, volume: -12 }).connect(lp);
      return { node: s, trigger: (f, d, t, v) => s.triggerAttackRelease(f, d, t, v) };
    }
    case 'vibes': {
      const trem = new T.Tremolo(5, 0.4).connect(out).start();
      disposables.push(trem);
      const s = new T.FMSynth({ harmonicity: 4, modulationIndex: 1.2, envelope: { attack: 0.002, decay: 1.2, sustain: 0.1, release: 1 }, volume: -6 }).connect(trem);
      return { node: s, trigger: (f, d, t, v) => s.triggerAttackRelease(f, d, t, v) };
    }
    case 'organ':
      return mono(new T.Synth({ oscillator: { type: 'fatsine', count: 3, spread: 25 }, envelope: { attack: 0.01, decay: 0.1, sustain: 0.9, release: 0.15 }, volume: -10 }));
    case 'choir': {
      const vib = new T.Vibrato(4.5, 0.15).connect(out);
      disposables.push(vib);
      const s = new T.AMSynth({ harmonicity: 2, oscillator: { type: 'sine' }, envelope: { attack: 0.25, decay: 0.3, sustain: 0.8, release: 0.8 }, volume: -6 }).connect(vib);
      return { node: s, trigger: (f, d, t, v) => s.triggerAttackRelease(f, d, t, v) };
    }
    case 'brass':
      return mono(new T.MonoSynth({ oscillator: { type: 'sawtooth' }, filter: { Q: 1, type: 'lowpass' }, filterEnvelope: { attack: 0.06, decay: 0.2, sustain: 0.6, baseFrequency: 300, octaves: 2.5 }, envelope: { attack: 0.04, decay: 0.1, sustain: 0.8, release: 0.15 }, volume: -12 }));
    case 'softkeys':
    default: {
      const lp = new T.Filter(1800, 'lowpass').connect(out);
      disposables.push(lp);
      const s = new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.02, decay: 0.6, sustain: 0.3, release: 0.9 }, volume: -4 }).connect(lp);
      return { node: s, trigger: (f, d, t, v) => s.triggerAttackRelease(f, d, t, v) };
    }
  }
}

function articulation(emotion: Emotion | null | undefined) {
  switch (emotion) {
    case 'joyful':
      return { len: 0.6, vel: 0.85 };
    case 'playful':
      return { len: 0.5, vel: 0.8 };
    case 'calm':
      return { len: 1.0, vel: 0.55 };
    case 'grateful':
      return { len: 0.95, vel: 0.65 };
    default:
      return { len: 0.85, vel: 0.7 };
  }
}

// Schedules backing parts for `beats` beats starting at `start` seconds.
function scheduleBacking(T: Tone, p: SoundProfile, out: ToneNS.ToneAudioNode, start: number, beats: number, spb: number, layer: 'all' | 'base') {
  const swingOff = (eighth: number) => (eighth % 2 === 1 ? p.swing * spb * 0.5 : 0);
  if (p.pad !== 'none') {
    const pad = new T.PolySynth(T.AMSynth, { envelope: { attack: p.pad === 'ambient' ? 1.5 : 0.6, decay: 0.5, sustain: 0.8, release: 2 }, volume: p.pad === 'strings' ? -20 : -22 }).connect(out);
    disposables.push(pad);
    const chord = p.pad === 'ambient' ? ['C3', 'G3', 'D4'] : ['C3', 'E3', 'G3'];
    for (let b = 0; b < beats; b += 8) pad.triggerAttackRelease(chord, Math.min(8, beats - b) * spb, start + b * spb, 0.5);
  }
  if (layer === 'base') return;
  if (p.bass !== 'none') {
    const bass = new T.MonoSynth({ oscillator: { type: p.bass === 'synth' ? 'square' : 'triangle' }, filter: { Q: 2, type: 'lowpass', frequency: 600 }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.2 }, volume: p.bass === 'synth' ? -14 : -12 }).connect(out);
    disposables.push(bass);
    const walking = ['C2', 'E2', 'G2', 'A2', 'C3', 'A2', 'G2', 'E2'];
    for (let b = 0; b < beats; b++) {
      if (p.bass === 'walking') bass.triggerAttackRelease(walking[b % walking.length], spb * 0.9, start + b * spb, 0.7);
      else if (p.bass === 'pulse') for (const e of [0, 1]) bass.triggerAttackRelease('C2', spb * 0.35, start + b * spb + e * spb * 0.5 + swingOff(e), e ? 0.45 : 0.65);
      else if (p.bass === 'drone') {
        if (b % 8 === 0) bass.triggerAttackRelease('C2', Math.min(8, beats - b) * spb, start + b * spb, 0.45);
      }
      else if (p.bass === 'synth') for (const e of [0, 1]) bass.triggerAttackRelease(b % 8 < 4 ? 'C2' : 'A1', spb * 0.4, start + b * spb + e * spb * 0.5 + swingOff(e), 0.7);
      else if (b % 4 === 0) bass.triggerAttackRelease(b % 8 === 0 ? 'C2' : 'G1', spb * 3.5, start + b * spb, 0.6);
    }
  }
  if (p.drums !== 'none') {
    const kick = new T.MembraneSynth({ volume: p.drums === 'hand' ? -14 : -8, octaves: p.drums === 'hand' ? 2 : 6 }).connect(out);
    const hat = new T.NoiseSynth({ noise: { type: p.drums === 'brush' ? 'pink' : 'white' }, envelope: { attack: p.drums === 'brush' ? 0.02 : 0.001, decay: p.drums === 'brush' ? 0.18 : 0.05, sustain: 0 }, volume: p.drums === 'brush' ? -26 : -24 }).connect(out);
    disposables.push(kick, hat);
    for (let b = 0; b < beats; b++) {
      const t = start + b * spb;
      if (p.drums === 'electro') {
        kick.triggerAttackRelease('C1', '8n', t);
        hat.triggerAttackRelease('16n', t + spb * 0.5);
      } else if (p.drums === 'funk') {
        if (b % 4 === 0) kick.triggerAttackRelease('C1', '8n', t);
        if (b % 4 === 2) kick.triggerAttackRelease('C1', '8n', t + spb * 0.5);
        for (const e of [0, 1]) hat.triggerAttackRelease('32n', t + e * spb * 0.5 + swingOff(e), e ? 0.5 : 0.9);
      } else if (p.drums === 'brush') {
        hat.triggerAttackRelease('16n', t, b % 2 ? 0.9 : 0.4);
        hat.triggerAttackRelease('32n', t + spb * 0.5 + swingOff(1), 0.3);
      } else if (p.drums === 'hand') {
        kick.triggerAttackRelease(b % 2 ? 'G3' : 'C3', '16n', t, 0.8);
        kick.triggerAttackRelease('E3', '32n', t + spb * 0.5 + swingOff(1), 0.4);
      } else if (p.drums === 'shaker') {
        for (const q of [0, 1, 2, 3]) hat.triggerAttackRelease('64n', t + q * spb * 0.25, q % 2 ? 0.25 : 0.5);
      } else if (p.drums === 'march') {
        if (b % 2 === 0) kick.triggerAttackRelease('C1', '8n', t);
        else hat.triggerAttackRelease('16n', t, 1);
        if (b % 4 === 3) for (const q of [1, 2, 3]) hat.triggerAttackRelease('64n', t + q * spb * 0.25, 0.4);
      } else if (p.drums === 'lofi') {
        if (b % 4 === 0) kick.triggerAttackRelease('C1', '8n', t, 0.8);
        if (b % 4 === 1) kick.triggerAttackRelease('C1', '16n', t + spb * 0.5 + swingOff(1), 0.5);
        if (b % 2 === 1) hat.triggerAttackRelease('16n', t, 0.7);
        hat.triggerAttackRelease('64n', t + spb * 0.5 + swingOff(1), 0.2);
      } else if (p.drums === 'waltz') {
        // Three-beat feel over the shared 4/4 grid: strong-weak-weak.
        if (b % 3 === 0) kick.triggerAttackRelease('C1', '8n', t, 0.8);
        else hat.triggerAttackRelease('32n', t, 0.45);
      }
    }
  }
}

function scheduleMotif(T: Tone, p: SoundProfile, out: ToneNS.ToneAudioNode, m: PlayableMotif, start: number, spb: number): number {
  const lead = makeLead(T, p, out);
  disposables.push(lead.node);
  const art = articulation(m.emotion);
  let beat = 0;
  m.motif.forEach((idx, i) => {
    const d = m.durations[i] ?? 1;
    // Swing pushes notes that fall on the off-beat eighth.
    const off = Math.abs((beat * 2) % 2 - 1) < 1e-6 ? p.swing * spb * 0.5 : 0;
    lead.trigger(midiFreq(T, indexToMidi(idx, p.octave)), Math.max(0.08, d * spb * art.len), start + beat * spb + off, art.vel);
    beat += d;
  });
  return beat;
}

async function prepare(key: string): Promise<{ T: Tone; out: ToneNS.ToneAudioNode } | null> {
  stop();
  setState({ status: 'loading', key });
  try {
    const T = await loadTone();
    await T.start();
    if (T.getContext().state !== 'running') throw new Error('Audio is blocked by the browser.');
    if (!master) {
      master = new T.Volume(toDb()).toDestination();
      master.mute = muted;
    }
    return { T, out: master };
  } catch (e) {
    setState({ status: 'blocked', message: e instanceof Error ? e.message : 'Audio could not start.' });
    return null;
  }
}

function finishAfter(seconds: number, key: string) {
  stopTimer = setTimeout(() => {
    if (state.status === 'playing' && state.key === key) stop();
  }, seconds * 1000);
}

export async function playMotif(key: string, m: PlayableMotif, profileId: string, opts: { bpm?: number } = {}): Promise<void> {
  const ready = await prepare(key);
  if (!ready) return;
  const { T, out } = ready;
  const p = getProfile(profileId);
  const spb = 60 / (opts.bpm ?? p.bpm);
  const verb = new T.Freeverb({ roomSize: 0.7, dampening: 3000, wet: p.reverb }).connect(out);
  disposables.push(verb);
  const start = T.now() + 0.08;
  const beats = m.durations.reduce((a, b) => a + b, 0);
  const bars = Math.ceil(beats / 4) * 4;
  scheduleBacking(T, p, verb, start, bars, spb, 'all');
  scheduleMotif(T, p, verb, m, start, spb);
  setState({ status: 'playing', key });
  finishAfter(bars * spb + 2.5, key);
}

export async function playHeartbeat(key: string, arr: HeartbeatArrangement): Promise<void> {
  const ready = await prepare(key);
  if (!ready) return;
  const { T, out } = ready;
  const spb = 60 / arr.bpm;
  const start = T.now() + 0.1;
  const verb = new T.Freeverb({ roomSize: 0.75, dampening: 2800, wet: 0.3 }).connect(out);
  disposables.push(verb);
  // One shared warm bed under everything keeps local timbres in one key and tempo.
  scheduleBacking(T, getProfile('default'), verb, start, arr.totalBeats, spb, 'base');
  // Fewer segments get a little more level; many segments are pulled down to avoid loudness build-up.
  const gain = new T.Volume(arr.segments.length > 6 ? -3 : 0).connect(verb);
  disposables.push(gain);
  for (const seg of arr.segments) {
    const p = getProfile(seg.profileId);
    scheduleBacking(T, { ...p, pad: 'none' }, gain, start + seg.startBeat * spb, 8, spb, 'all');
    scheduleMotif(T, p, gain, { motif: seg.motif, durations: seg.durations }, start + seg.startBeat * spb, spb);
  }
  setState({ status: 'playing', key });
  finishAfter(arr.totalBeats * spb + 3, key);
}

// The city replay: every Spark plays a short phrase of its own melody as its pin appears,
// and the band grows under it (a warm bed first, then each soundscape's beat after a third).
export async function playCityReplay(key: string, items: { motif: number[]; profileId: string }[], bpm = 100): Promise<number | null> {
  const ready = await prepare(key);
  if (!ready) return null;
  const { T, out } = ready;
  const spb = 60 / bpm;
  const start = T.now() + 0.15;
  const total = Math.max(8, Math.ceil((items.length + 3) / 4) * 4);
  const verb = new T.Freeverb({ roomSize: 0.75, dampening: 2800, wet: 0.3 }).connect(out);
  disposables.push(verb);
  scheduleBacking(T, getProfile('default'), verb, start, total, spb, 'base');
  const third = Math.floor(items.length / 3 / 4) * 4;
  if (items.length >= 6) scheduleBacking(T, { ...getProfile('default'), pad: 'none' }, verb, start + third * spb, total - third, spb, 'all');
  const lead = new T.Volume(-2).connect(verb);
  disposables.push(lead);
  items.forEach((it, i) => scheduleMotif(T, getProfile(it.profileId), lead, { motif: it.motif.slice(0, 3), durations: [0.25, 0.25, 0.5] }, start + i * spb, spb));
  setState({ status: 'playing', key });
  finishAfter(total * spb + 3, key);
  return (start - T.now()) * 1000;
}

// Chords that sit well under C major pentatonic motifs, one per bar.
const SONG_CHORDS = [
  ['C3', 'E3', 'G3', 'C4'],
  ['A2', 'E3', 'A3', 'C4'],
  ['C3', 'G3', 'C4', 'E4'],
  ['G2', 'D3', 'G3', 'C4'],
];

// Plays the personal song with only the layers the person has unlocked so far.
export async function playMySong(key: string, song: MySong): Promise<void> {
  const ready = await prepare(key);
  if (!ready) return;
  const { T, out } = ready;
  const spb = 60 / song.bpm;
  const start = T.now() + 0.1;
  const home = getProfile(song.homeProfileId);
  const verb = new T.Freeverb({ roomSize: 0.72, dampening: 3000, wet: 0.28 }).connect(out);
  disposables.push(verb);
  if (!song.level) {
    // Nothing unlocked yet: a single quiet note as a promise of what is to come.
    const s = new T.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.3, decay: 1, sustain: 0.2, release: 2 }, volume: -10 }).connect(verb);
    disposables.push(s);
    s.triggerAttackRelease('C4', 2, start, 0.5);
    setState({ status: 'playing', key });
    finishAfter(4, key);
    return;
  }

  // 1. Bass: the person's own motifs two octaves down, so the groove is theirs from the first Spark.
  const bass = new T.MonoSynth({ oscillator: { type: 'triangle' }, filter: { Q: 1.5, type: 'lowpass', frequency: 700 }, envelope: { attack: 0.01, decay: 0.25, sustain: 0.6, release: 0.25 }, volume: -6 }).connect(out);
  disposables.push(bass);
  if (song.layers.bass) for (const ph of song.phrases) {
    let beat = 0;
    ph.motif.forEach((idx, i) => {
      const d = ph.durations[i] ?? 1;
      bass.triggerAttackRelease(T.Frequency(indexToMidi(idx, -2), 'midi').toFrequency(), Math.max(0.1, d * spb * 0.9), start + (ph.startBeat + beat) * spb, 0.8);
      beat += d;
    });
  }

  // 2. Rhythm: the home soundscape's beat, or a light shaker when it has none.
  if (song.layers.rhythm) scheduleBacking(T, { ...home, bass: 'none', pad: 'none', drums: home.drums === 'none' ? 'shaker' : home.drums }, verb, start, song.totalBeats, spb, 'all');

  // 3. Guitar: one strummed chord per bar, notes a few milliseconds apart like a real strum.
  if (song.layers.guitar) {
    const gtr = new T.PolySynth(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.003, decay: 1.4, sustain: 0.05, release: 0.8 }, volume: -16 }).connect(verb);
    disposables.push(gtr);
    for (let bar = 0; bar * 4 < song.totalBeats; bar++) {
      const chord = SONG_CHORDS[bar % SONG_CHORDS.length];
      for (const off of [0, 2]) chord.forEach((n, i) => gtr.triggerAttackRelease(n, spb * 1.8, start + (bar * 4 + off) * spb + i * 0.018, off ? 0.45 : 0.7));
    }
  }

  // 4. Melody: each phrase on its own soundscape's lead instrument.
  if (song.layers.melody) for (const ph of song.phrases) scheduleMotif(T, getProfile(ph.profileId), verb, ph, start + ph.startBeat * spb, spb);

  const echoBus = new T.Volume(-8).connect(verb);
  disposables.push(echoBus);
  for (const e of song.echoes) scheduleMotif(T, { ...getProfile('altstadt'), octave: 1 }, echoBus, { ...e, emotion: 'calm' }, start + e.startBeat * spb, spb);
  if (song.sparkleBeats.length) {
    const bell = new T.FMSynth({ harmonicity: 5, modulationIndex: 8, envelope: { attack: 0.001, decay: 0.8, sustain: 0, release: 0.6 }, volume: -18 }).connect(verb);
    disposables.push(bell);
    song.sparkleBeats.forEach((b, i) => bell.triggerAttackRelease(['C6', 'E6', 'G6', 'A6'][i % 4], 0.3, start + (b + 0.5) * spb, 0.6));
  }
  setState({ status: 'playing', key });
  finishAfter(song.totalBeats * spb + 3, key);
}

export function stop() {
  if (stopTimer) clearTimeout(stopTimer);
  stopTimer = null;
  const toDispose = disposables;
  disposables = [];
  // Releasing synths that are mid-note clicks less if disposal waits a moment.
  toDispose.forEach((d) => {
    try {
      (d as unknown as { releaseAll?: () => void }).releaseAll?.();
    } catch {
      /* not a PolySynth */
    }
  });
  setTimeout(() => toDispose.forEach((d) => d.dispose()), 60);
  if (state.status !== 'idle' && state.status !== 'blocked') setState({ status: 'idle' });
}
