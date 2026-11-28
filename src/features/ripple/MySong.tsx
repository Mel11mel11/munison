import { useEffect, useMemo, useState } from 'react';
import { backend, type MyRipple } from '../../lib/db';
import { useApp } from '../../lib/store';
import { Link } from 'react-router-dom';
import { composeMySong, type MySongInput } from '../music/mysong';
import { playMySong, stop } from '../music/engine';
import { usePlayer } from '../../components/MotifPlayer';
import { getProfile } from '../../data/soundscapes';
import { Icon, WithIcon } from '../../components/NavIcons';

const SEEN_KEY = 'munison-song-level';

export function mySongInput(data: MyRipple, inbox: { dna: MySongInput['receivedGifts'][number]['dna'] }[]): MySongInput {
  return {
    sparks: data.sparks.filter((s) => s.text).map((s) => ({ id: s.id, createdAt: s.createdAt, dna: s.dna, text: s.text, kind: s.kind })),
    receivedGifts: inbox.map((g) => ({ dna: g.dna })),
    smileBacks: data.smileBacks,
    missionsCompleted: data.missionsCompleted,
  };
}

// Loads what the song needs and keeps it fresh when new Sparks, gifts or replies arrive.
export function useMySongInput(): MySongInput | null {
  const { inbox } = useApp();
  const [data, setData] = useState<MyRipple | null>(null);
  useEffect(() => {
    const load = () => backend.myRipple().then(setData).catch(() => undefined);
    load();
    return backend.subscribe(() => load());
  }, []);
  return useMemo(() => (data ? mySongInput(data, inbox) : null), [data, inbox]);
}

function readSeen(): number | null {
  try {
    const v = localStorage.getItem(SEEN_KEY);
    return v === null ? null : Number(v);
  } catch {
    return null;
  }
}

export function MySongCard({ input, compact = false }: { input: MySongInput; compact?: boolean }) {
  const song = useMemo(() => composeMySong(input), [input]);
  const player = usePlayer();
  const playing = (player.status === 'playing' || player.status === 'loading') && player.key === 'my-song';
  const home = getProfile(song.homeProfileId);
  const [unlocked, setUnlocked] = useState<string | null>(null);

  // Celebrate a newly unlocked layer once, the first time the person sees it.
  useEffect(() => {
    if (compact) return;
    const seen = readSeen();
    if (seen !== null && song.level > seen) setUnlocked(song.order[song.level - 1].label);
    try {
      localStorage.setItem(SEEN_KEY, String(song.level));
    } catch {
      /* celebration simply shows again next time */
    }
  }, [song.level, song.order, compact]);

  const playButton = (
    <button type="button" className={playing ? 'btn-ghost' : 'btn-gold'} onClick={() => (playing ? stop() : void playMySong('my-song', song))} aria-pressed={playing}>
      <WithIcon icon={playing ? 'stop' : 'play'}>{playing ? 'Stop' : song.level ? 'Play your song' : 'Hear the first note'}</WithIcon>
    </button>
  );

  if (compact)
    return (
      <Link to="/me" className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold/20 text-forest">
          <Icon name="listen" className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-forest">Your song</span>
          <span className="block text-sm text-muted">
            {song.level}/{song.order.length} layers{song.next ? ` · ${song.next.at - song.points} more kind act${song.next.at - song.points === 1 ? '' : 's'} to “${song.next.label}”` : ' · complete'}
          </span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-forest/10">
            <span className="block h-full rounded-full bg-gold" style={{ width: `${Math.round(song.progressToNext * 100)}%` }} />
          </span>
        </span>
      </Link>
    );

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-gold-2 uppercase">Your song</p>
          <h2 className="font-display text-2xl font-bold text-forest">{song.level ? `Level ${song.level} of ${song.order.length}` : 'Waiting for its first note'}</h2>
          <p className="text-sm text-muted">
            Built from your own Sparks, in the colour of {home.name}. The band joins one instrument at a time, in an order set by the kind of good you do most: {song.order.slice(0, 4).map((l) => l.label.toLowerCase()).join(', ')}. Every kind act, kind word, gift you receive and SmileBack counts the same, wherever and however you can give.
          </p>
        </div>
        {playButton}
      </div>
      <p className="flex items-center gap-2 rounded-2xl bg-sky/15 px-3 py-2 text-sm text-forest">
        <Icon name="listen" className="h-4 w-4 shrink-0" />
        {song.leadReason}
      </p>

      {unlocked && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-gold/20 p-3 text-sm text-forest" role="status">
          <span>
            New layer unlocked: <strong>{unlocked}</strong>. Press play to hear it.
          </span>
          <Icon name="spread" className="h-5 w-5 shrink-0" />
        </div>
      )}

      <div>
        <div className="mb-1 flex justify-between text-xs text-muted">
          <span>{song.points} kind contributions</span>
          <span>{song.next ? `${song.next.at - song.points} more to “${song.next.label}”` : 'All layers unlocked'}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-forest/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(song.progressToNext * 100)} aria-label="Progress to the next layer">
          <div className="h-full rounded-full bg-gradient-to-r from-gold to-rose transition-all" style={{ width: `${Math.round(song.progressToNext * 100)}%` }} />
        </div>
      </div>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {song.order.map((l) => {
          const on = song.layers[l.id];
          return (
            <li key={l.id} className={`rounded-2xl p-3 text-sm ring-1 ${on ? 'bg-forest text-cream ring-forest' : 'bg-white/60 text-muted ring-forest/10'}`}>
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span>{l.label}</span>
                <Icon name={on ? 'check' : 'lock'} className={`h-4 w-4 ${on ? 'text-gold' : ''}`} />
              </div>
              <div className={`mt-0.5 text-xs ${on ? 'text-cream/75' : ''}`}>{on ? l.hint : `Unlocks at ${l.at}`}</div>
            </li>
          );
        })}
      </ol>

      {song.phrases.length > 0 && (
        <div className="flex h-10 items-end gap-1 overflow-hidden" aria-hidden>
          {song.phrases.map((ph, i) => (
            <span key={i} className={`flex-1 rounded-t-md ${playing ? 'pulse-bar' : ''}`} style={{ height: `${35 + (ph.motif.reduce((a, b) => a + b, 0) / ph.motif.length) * 7}%`, background: getProfile(ph.profileId).color, animationDelay: `${i * 80}ms` }} />
          ))}
        </div>
      )}
      {!song.level && (
        <Link to="/spread" className="btn-primary w-full">
          <WithIcon icon="spread">Add your first note</WithIcon>
        </Link>
      )}
    </section>
  );
}
