import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../lib/store';
import { StoryCard } from './StoryCard';
import { MissionCard } from '../missions/MissionCard';
import { arrangeHeartbeat, berlinDay } from '../music/heartbeat';
import { HeartbeatButton } from '../../components/MotifPlayer';
import { playMotif } from '../music/engine';
import { pickDaily } from '../missions/pick';
import { WaveMark } from '../../components/Brand';
import { openWelcome } from '../../components/Welcome';
import { MySongCard, useMySongInput } from '../ripple/MySong';
import { Icon, WithIcon } from '../../components/NavIcons';

export function Home() {
  const { stories, missions, completed, sparks, unread, inbox } = useApp();
  const nav = useNavigate();
  const songInput = useMySongInput();
  const today = berlinDay(new Date());
  const story = useMemo(() => pickDaily(stories, today, 'story'), [stories, today]);
  const mission = useMemo(() => pickDaily(missions.filter((m) => !completed.has(m.id)), today, 'mission') ?? missions[0], [missions, completed, today]);
  const heartbeat = useMemo(() => arrangeHeartbeat(sparks.map((s) => ({ id: s.id, createdAt: s.createdAt, dna: s.dna, isDemo: s.isDemo })), today), [sparks, today]);

  function surprise() {
    if (!sparks.length) return nav('/map');
    const s = sparks[Math.floor(Math.random() * sparks.length)];
    void playMotif(`spark-${s.id}`, s.dna, s.dna.profileId);
    nav(`/spark/${s.id}`);
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] bg-forest p-6 text-cream md:p-8">
        <WaveMark className="mb-4 h-10 w-auto md:h-12" animate />
        <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Happiness is contagious</p>
        <h1 className="mt-2 font-display text-4xl leading-[1.05] font-bold md:text-5xl">Good things are happening.</h1>
        <p className="mt-3 max-w-md text-cream/80">Different people. Different neighbourhoods. Different rhythms. One city in unison.</p>
        <button className="mt-2 text-sm font-semibold text-gold underline underline-offset-4" onClick={openWelcome}>
          How does munison work?
        </button>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/mail" className="btn bg-cream text-forest"><WithIcon icon="discover">I need a little joy{unread > 0 ? ` (${unread})` : ''}</WithIcon></Link>
          <button onClick={surprise} className="btn bg-cream/10 text-cream ring-1 ring-cream/30"><WithIcon icon="dice">Surprise me, Munich</WithIcon></button>
          <Link to="/spread" className="btn-gold"><WithIcon icon="heart">I have joy to share</WithIcon></Link>
        </div>
      </section>

      {story && (
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold text-forest">BrightSide</h2>
            <Link to="/brightside" className="text-sm font-semibold text-forest underline">All stories</Link>
          </div>
          <StoryCard story={story} />
        </section>
      )}

      {mission && (
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold text-forest">Daily Good</h2>
            <Link to="/daily-good" className="text-sm font-semibold text-forest underline">More missions</Link>
          </div>
          <MissionCard mission={mission} done={completed.has(mission.id)} />
        </section>
      )}

      {songInput && <MySongCard input={songInput} compact />}

      <section className="grid gap-3 sm:grid-cols-2">
        <Link to="/mail" className="card flex flex-wrap items-center gap-4 p-4 transition hover:-translate-y-0.5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-rose/15 text-forest"><Icon name="mail" className="h-6 w-6" /></span>
          <span>
            <span className="block font-semibold text-forest">Happy Mail</span>
            <span className="text-sm text-muted">{unread ? `${unread} unread gift${unread > 1 ? 's' : ''}` : inbox.length ? 'Read your gifts' : 'A kind word may be waiting'}</span>
          </span>
        </Link>
        <Link to="/map" className="card flex flex-wrap items-center gap-4 p-4 transition hover:-translate-y-0.5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky/15 text-forest"><Icon name="pulse" className="h-6 w-6" /></span>
          <span>
            <span className="block font-semibold text-forest">CityPulse</span>
            <span className="text-sm text-muted">See Munich smile · {sparks.length} public Sparks</span>
          </span>
        </Link>
      </section>

      <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-forest">City Heartbeat</h2>
          <p className="text-sm text-muted">
            {heartbeat.isPreview ? 'No Sparks yet today: a quiet preview motif plays.' : `Today’s composition from ${heartbeat.includedCount} of ${heartbeat.eligibleCount} Sparks${heartbeat.usesDemo ? ' (includes demo examples)' : ''}.`}
          </p>
        </div>
        <HeartbeatButton arrangement={heartbeat} />
      </section>
    </div>
  );
}
