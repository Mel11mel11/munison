import type * as ToneNS from 'tone';
import { getProfile, type SoundProfile } from '../../data/soundscapes';
import { indexToMidi, type Emotion } from './dna';
import type { HeartbeatArrangement } from './heartbeat';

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
