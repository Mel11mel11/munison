import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp, errorMessage } from '../../lib/store';
import { backend } from '../../lib/db';
import { AiBadge, Empty, ErrorBox, PageHeader } from '../../components/ui';
import { SparkComposer, shorten } from '../spread/SparkComposer';
import { categoryMeta } from '../discover/StoryCard';
import { DISTRICT_BY_CODE } from '../../lib/geo/places';
import { Icon, WithIcon } from '../../components/NavIcons';
import { buzz } from '../../lib/haptics';

type Step = 'view' | 'accepted' | 'record';

export function MissionFlow() {
  const { id } = useParams();
  const { missions, stories, completed, refreshMissions, toast } = useApp();
  const mission = missions.find((m) => m.id === id);
  const [step, setStep] = useState<Step>('view');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!mission) return <Empty icon="compass" title="Mission not found" />;
  const story = stories.find((s) => s.id === mission.newsId);
  const done = completed.has(mission.id);
  const cat = categoryMeta(mission.category);

  async function markDone() {
    setBusy(true);
    setError(null);
    try {
      const r = await backend.completeMission(mission!.id);
      buzz([20, 40, 30]);
      await refreshMissions();
      toast(r.alreadyCompleted ? 'Already marked as done ✓' : 'Wonderful! Marked as done ✓');
      setStep('record');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader back="/daily-good" kicker={`Daily Good · ${cat.label}`} title={mission.title} />
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap gap-2 text-xs text-muted">
          <WithIcon icon="clock">~{mission.estimatedMinutes} min</WithIcon>
          {mission.aiGenerated && <AiBadge>AI-suggested, grounded in the source</AiBadge>}
          {done && <span className="rounded-full bg-forest px-2 py-0.5 font-semibold text-cream"><WithIcon icon="check">Done</WithIcon></span>}
        </div>
        <p>{mission.description}</p>
        <ol className="space-y-2">
          {mission.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold/25 text-xs font-bold text-forest">{i + 1}</span>
              <span className="text-sm">{s}</span>
            </li>
          ))}
        </ol>
        {mission.accessibilityNotes && <p className="flex items-start justify-between gap-3 rounded-2xl bg-sky/10 p-3 text-sm"><span>{mission.accessibilityNotes}</span><Icon name="access" className="h-5 w-5 shrink-0 text-sky" /></p>}
        {story && (
          <p className="text-sm text-muted">
            Inspired by: <Link to={`/brightside/${story.id}`} className="font-semibold text-forest underline">{story.title}</Link>
          </p>
        )}
        <p className="text-xs text-muted">Entirely voluntary. No spending, no forced interaction, no photos of strangers. Skip anytime and come back later.</p>
      </div>

      {error && <ErrorBox message={error} />}

      {step === 'view' && (
        <div className="flex flex-wrap gap-2">
          <button className="btn-gold" onClick={() => setStep('accepted')}>
            I’ll do it
          </button>
          {done && (
            <button className="btn-ghost" onClick={() => setStep('record')}>
              Record a Spark about it
            </button>
          )}
          <Link to="/daily-good" className="btn-ghost">
            Maybe later
          </Link>
        </div>
      )}
      {step === 'accepted' && (
        <div className="card space-y-3 p-5 text-center">
          <p className="font-display text-xl font-bold text-forest"><WithIcon icon="heart">Go for it. Put the phone down for a bit.</WithIcon></p>
          <p className="text-sm text-muted">Come back when you’re done. We trust you: completion is self-reported.</p>
          <button className="btn-primary" disabled={busy} onClick={markDone}>
            {busy ? 'Saving…' : <WithIcon icon="check">I did it</WithIcon>}
          </button>
        </div>
      )}
      {step === 'record' && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-forest">Turn it into a Spark (optional)</h2>
          <p className="text-sm text-muted">Share a short reflection publicly on CityPulse or keep it private. Nothing is published without your OK.</p>
          <SparkComposer
            initialKind="mission"
            missionId={mission.id}
            allowPrivate
            suggestions={[
              `Did today’s Daily Good: ${mission.title.replace(/[.!]$/, '')}.`,
              ...(story ? [`Inspired by “${shorten(story.title, 55)}”, I did my own small good deed.`] : []),
              `${mission.estimatedMinutes} minutes of kindness: ${mission.title.charAt(0).toLowerCase()}${mission.title.slice(1).replace(/[.!]$/, '')}. Worth it.`,
            ]}
            initialPlace={story?.districtCode ? { landmarkId: null, districtCode: story.districtCode, point: DISTRICT_BY_CODE[story.districtCode].center } : null}
          />
        </section>
      )}
    </div>
  );
}
