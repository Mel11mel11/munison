import { useEffect, useMemo, useState, type ReactNode } from 'react';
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

// The band grows one instrument at a time; naming the ensemble says more than "level 3 of 6".
const ENSEMBLE = ['Waiting for its first note', 'Your song has begun', 'A duo is playing', 'Your trio is playing', 'Your quartet is playing', 'Your quintet is playing', 'Your full band is playing'];

// Small line drawings, one per instrument, in the app's icon style.
const INSTRUMENT_ICON: Record<string, ReactNode> = {
  bass: <path d="M5 19c2-1 3-3 3-6s1-6 4-8M8 13h4M15 4l3 3M12 8l4-4" />,
  rhythm: (
    <>
      <ellipse cx="12" cy="9" rx="7" ry="3" />
      <path d="M5 9v6c0 1.7 3.1 3 7 3s7-1.3 7-3V9M8 3l3 4M16 3l-3 4" />
    </>
  ),
  guitar: <path d="M14 10l6-6M18 2l4 4M9 11a4 4 0 1 0 4 4c0-1 .5-1.5 1.5-1.5L10.5 9.5C10.5 10.5 10 11 9 11zM8 16l.01 0" />,
  melody: (
    <>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </>
  ),
  echoes: <path d="M8 12a4 4 0 0 1 4-4M5 12a7 7 0 0 1 7-7M2 12a10 10 0 0 1 10-10M12 12l9 9" />,
  sparkles: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" />,
};

function InstrumentIcon({ id, className = 'h-5 w-5' }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {INSTRUMENT_ICON[id]}
    </svg>
  );
}

export function MySongCard({ input, compact = false }: { input: MySongInput; compact?: boolean }) {
  const song = useMemo(() => composeMySong(input), [input]);
  const player = usePlayer();
  const playing = (player.status === 'playing' || player.status === 'loading') && player.key === 'my-song';
  const home = getProfile(song.homeProfileId);
  const [unlocked, setUnlocked] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const total = song.order.length;
  const toNext = song.next ? song.next.at - song.points : 0;
  const maxAt = song.order.at(-1)?.at ?? 1;

  // Celebrate a newly unlocked instrument once, the first time the person sees it.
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
            {song.level} of {total} instruments{song.next ? ` · ${toNext} more kind act${toNext === 1 ? '' : 's'} until the ${song.next.label}` : ' · full band'}
          </span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-forest/10">
            <span className="block h-full rounded-full bg-gold" style={{ width: `${Math.round(song.progressToNext * 100)}%` }} />
          </span>
        </span>
      </Link>
    );

  const sources = [
    { label: 'Sparks', n: input.sparks.length, color: '#DDA63D' },
    { label: 'Gifts received', n: input.receivedGifts.length, color: '#C47785' },
    { label: 'SmileBacks', n: input.smileBacks, color: '#679CBA' },
    { label: 'Daily Goods', n: input.missionsCompleted, color: '#5E8C61' },
  ];
  const shown = song.order.find((l) => l.id === focus) ?? song.next ?? song.order[song.level - 1];

  return (
    <section className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.18em] text-gold-2 uppercase">Your song</p>
          <h2 className="font-display text-2xl leading-tight font-bold text-forest">{ENSEMBLE[song.level]}</h2>
          <p className="mt-1 text-sm text-muted">
            {song.level ? `${song.level} of ${total} instruments, ` : ''}made from your own kind acts in the colour of {home.name}.
          </p>
        </div>
        {playButton}
      </div>

      {unlocked && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-gold/20 p-3 text-sm text-forest" role="status">
          <span>
            The <strong>{unlocked}</strong> just joined your band. Press play to hear it.
          </span>
          <Icon name="spread" className="h-5 w-5 shrink-0" />
        </div>
      )}

      {/* The band: lit instruments are playing, the ring marks the next one to join. */}
      <div>
        <ol className="grid grid-cols-6 gap-1" aria-label="Your band">
          {song.order.map((l) => {
            const on = song.layers[l.id];
            const isNext = song.next?.id === l.id;
            return (
              <li key={l.id}>
                <button
                  type="button"
                  className="flex w-full flex-col items-center gap-1.5 rounded-2xl py-1 text-center"
                  onClick={() => setFocus(focus === l.id ? null : l.id)}
                  aria-pressed={shown?.id === l.id}
                  aria-label={`${l.label}: ${on ? 'playing' : `joins at ${l.at} kind acts`}`}
                >
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-full transition ${on ? `bg-forest text-gold ${playing ? 'pulse-soft' : ''}` : isNext ? 'border-2 border-dashed border-gold bg-gold/10 text-gold-2' : 'bg-forest/[0.06] text-forest/35'} ${shown?.id === l.id ? 'ring-2 ring-gold ring-offset-2 ring-offset-cream' : ''}`}
                  >
                    <InstrumentIcon id={l.id} />
                  </span>
                  <span className={`text-[11px] leading-tight font-semibold ${on ? 'text-forest' : 'text-muted'}`}>{l.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {shown && (
          <p className="mt-3 rounded-2xl bg-cream-2/70 px-3 py-2 text-sm text-forest">
            <strong>{shown.label}</strong>
            {song.layers[shown.id] ? ' · playing. ' : shown.id === song.next?.id ? ` · joins in ${toNext} more kind act${toNext === 1 ? '' : 's'}. ` : ` · joins at ${shown.at} kind acts. `}
            <span className="text-muted">{shown.hint}</span>
          </p>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex justify-between text-xs text-muted">
          <span>
            <strong className="text-forest">{song.points}</strong> kind act{song.points === 1 ? '' : 's'} so far
          </span>
          <span>{song.next ? `next: ${song.next.label} at ${song.next.at}` : 'Every instrument is playing'}</span>
        </div>
        {/* The whole journey to the full band, with a mark where each instrument joins. */}
        <div className="relative h-2.5 rounded-full bg-forest/10" role="progressbar" aria-valuemin={0} aria-valuemax={maxAt} aria-valuenow={Math.min(song.points, maxAt)} aria-label="Kind acts towards the full band">
          <div className="h-full rounded-full bg-gradient-to-r from-gold to-rose transition-all" style={{ width: `${Math.min(100, (song.points / maxAt) * 100)}%` }} />
          {song.order.map((l) => (
            <span key={l.id} className={`absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-full ${song.points >= l.at ? 'bg-white/90' : 'bg-forest/25'}`} style={{ left: `${(l.at / maxAt) * 100}%` }} aria-hidden />
          ))}
        </div>
      </div>

      {/* Where the notes come from: every kind of contribution counts the same. */}
      {song.points > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-semibold text-muted">Where your notes come from</p>
          <div className="flex h-3 overflow-hidden rounded-full" aria-hidden>
            {sources.filter((x) => x.n).map((x) => (
              <span key={x.label} style={{ flexGrow: x.n, background: x.color }} className="border-r-2 border-white last:border-r-0" />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/80">
            {sources.map((x) => (
              <li key={x.label} className={`flex items-center gap-1.5 ${x.n ? '' : 'opacity-45'}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: x.color }} aria-hidden />
                {x.n} {x.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="flex items-center gap-2 text-sm text-forest">
        <Icon name="listen" className="h-4 w-4 shrink-0 text-gold-2" />
        {song.leadReason}
      </p>

      {!song.level && (
        <Link to="/spread" className="btn-primary w-full">
          <WithIcon icon="spread">Add your first note</WithIcon>
        </Link>
      )}
    </section>
  );
}
