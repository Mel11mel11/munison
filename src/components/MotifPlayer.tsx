import { useEffect, useState } from 'react';
import { getPlayerState, playHeartbeat, playMotif, stop, subscribePlayer, type PlayableMotif, type PlayerState } from '../features/music/engine';
import type { HeartbeatArrangement } from '../features/music/heartbeat';
import { getProfile } from '../data/soundscapes';
import { motifNames } from '../features/music/dna';
import { Icon, WithIcon } from './NavIcons';

export function usePlayer(): PlayerState {
  const [s, setS] = useState(getPlayerState());
  useEffect(() => subscribePlayer(setS), []);
  return s;
}

interface Props {
  playKey: string;
  motif: PlayableMotif;
  profileId: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  bpm?: number;
}

export function PlayButton({ playKey, motif, profileId, label, size = 'md', bpm }: Props) {
  const s = usePlayer();
  const active = (s.status === 'playing' || s.status === 'loading') && s.key === playKey;
  const p = getProfile(profileId);
  const dims = size === 'lg' ? 'h-16 w-16 text-2xl' : size === 'sm' ? 'h-9 w-9 text-sm' : 'h-12 w-12 text-lg';
  return (
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        onClick={() => (active ? stop() : void playMotif(playKey, motif, profileId, { bpm }))}
        className={`${dims} relative grid shrink-0 place-items-center rounded-full text-cream shadow-md transition active:scale-95`}
        style={{ background: p.color }}
        aria-label={active ? 'Stop' : `Play ${label ?? 'motif'} in ${p.name} style`}
        aria-pressed={active}
      >
        {active && <span className="ripple-ring absolute inset-0 rounded-full" style={{ background: p.color }} aria-hidden />}
        <span className="relative">{s.status === 'loading' && active ? '…' : <Icon name={active ? 'stop' : 'play'} className="h-[0.9em] w-[0.9em]" />}</span>
      </button>
      {label !== undefined && (
        <div className="min-w-0 text-sm">
          <div className="font-semibold text-ink">{label}</div>
          <div className="truncate text-xs text-muted">
            {p.name} · {p.style} · {bpm ?? p.bpm} BPM
          </div>
        </div>
      )}
    </div>
  );
}

export function HeartbeatButton({ arrangement, playKey = 'heartbeat' }: { arrangement: HeartbeatArrangement; playKey?: string }) {
  const s = usePlayer();
  const active = (s.status === 'playing' || s.status === 'loading') && s.key === playKey;
  return (
    <button type="button" className={active ? 'btn-ghost' : 'btn-gold'} onClick={() => (active ? stop() : void playHeartbeat(playKey, arrangement))} aria-pressed={active}>
      <WithIcon icon={active ? 'stop' : 'play'}>{active ? 'Stop City Heartbeat' : 'Play City Heartbeat'}</WithIcon>
    </button>
  );
}

// Note heights follow pitch so the "shape" of a motif is visible, and recognisable across generations.
export function MotifViz({ motif, durations, color = '#DDA63D', highlight = 0, animate = false }: { motif: number[]; durations: number[]; color?: string; highlight?: number; animate?: boolean }) {
  const names = motifNames({ motif });
  return (
    <div className="flex h-12 items-end gap-1" role="img" aria-label={`Motif: ${names.join(' ')}`}>
      {motif.map((n, i) => (
        <span
          key={i}
          className={`rounded-t-md ${animate ? 'pulse-bar' : ''}`}
          title={names[i]}
          style={{
            height: `${20 + n * 8}%`,
            width: `${Math.max(6, (durations[i] ?? 1) * 10)}px`,
            background: i < highlight ? '#294D40' : color,
            opacity: i < highlight ? 1 : 0.85,
            animationDelay: `${i * 90}ms`,
          }}
        />
      ))}
    </div>
  );
}
