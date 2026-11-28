import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../lib/store';
import { backend, type PublicSpark } from '../../lib/db';
import { SOUND_PROFILES, getProfile } from '../../data/soundscapes';
import { arrangeHeartbeat, berlinDay, HEARTBEAT_BPM } from '../music/heartbeat';
import { HeartbeatButton, MotifViz, PlayButton } from '../../components/MotifPlayer';
import { DemoBadge, PageHeader } from '../../components/ui';
import { motifNames } from '../music/dna';
import { placeLabel } from '../../lib/geo/places';
import { WithIcon } from '../../components/NavIcons';

export function Listen() {
  const { sparks } = useApp();
  const [mine, setMine] = useState<PublicSpark[]>([]);
  const [sourceId, setSourceId] = useState<string>('');
  const [snapshotAt, setSnapshotAt] = useState(() => new Date());
  const [heartbeatSparks, setHeartbeatSparks] = useState(sparks);

  useEffect(() => {
    backend.myRipple().then((r) => setMine(r.sparks.filter((s) => s.text))).catch(() => undefined);
  }, []);

  const options = useMemo(() => [...mine, ...sparks.filter((s) => !s.isMine)], [mine, sparks]);
  const source = options.find((s) => s.id === sourceId) ?? options[0];
  const day = berlinDay(snapshotAt);
  // Snapshot is recomputed only on explicit refresh, so the piece doesn't shift mid-listen.
  const heartbeat = useMemo(() => arrangeHeartbeat(heartbeatSparks.map((s) => ({ id: s.id, createdAt: s.createdAt, dna: s.dna, isDemo: s.isDemo })), day), [heartbeatSparks, day]);
  const byId = new Map(sparks.map((s) => [s.id, s]));

  return (
    <div className="space-y-8">
      <PageHeader kicker="Listen" title="Hear Munich smile.">
        Every Spark carries a short original melody, its Happiness DNA. Where it happens decides how it sounds.
      </PageHeader>

      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-forest">City Heartbeat</h2>
            <p className="text-sm text-muted">
              {heartbeat.isPreview
                ? 'No public Sparks yet today (Europe/Berlin). This is a quiet preview motif, not citizen-generated.'
                : `Today’s composition: ${heartbeat.includedCount} of ${heartbeat.eligibleCount} eligible public Sparks, in sequence at a shared ${HEARTBEAT_BPM} BPM, each in its own soundscape.`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
              <span>Day {day}</span>
              <span>· Snapshot {snapshotAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
              {heartbeat.usesDemo && <DemoBadge>Includes demo Sparks</DemoBadge>}
            </div>
          </div>
          <button className="text-sm font-semibold text-forest underline" onClick={() => { setHeartbeatSparks(sparks); setSnapshotAt(new Date()); }}>
            <WithIcon icon="listen">Refresh snapshot</WithIcon>
          </button>
        </div>
        <HeartbeatButton arrangement={heartbeat} />
        <ol className="flex gap-1 overflow-x-auto pb-1" aria-label="Arrangement">
          {heartbeat.segments.map((seg, i) => {
            const p = getProfile(seg.profileId);
            const s = byId.get(seg.sparkId);
            return (
              <li key={i} className="min-w-24 shrink-0 rounded-2xl p-2 text-[11px] text-cream" style={{ background: p.color }} title={s?.text}>
                <div className="font-semibold">{p.name}</div>
                <div className="opacity-80">{s ? placeLabel(s) : 'base motif'}</div>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-muted">Pulse shows shared activity in MUNISON. It does not measure how happy Munich actually is.</p>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-forest">Soundscapes</h2>
          <p className="text-sm text-muted">Pick a Spark, then hear the same notes in different places. Try Olympiapark, then Schwabing.</p>
        </div>
        {source ? (
          <>
            <select className="input" value={source.id} onChange={(e) => setSourceId(e.target.value)} aria-label="Motif to compare">
              {options.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.isMine ? 'Mine: ' : s.isDemo ? 'Demo: ' : ''}
                  {s.text.slice(0, 60)}
                </option>
              ))}
            </select>
            <div className="card flex flex-wrap items-center gap-4 p-4">
              <MotifViz motif={source.dna.motif} durations={source.dna.durations} />
              <div className="text-xs text-muted">
                <div className="font-mono">{motifNames(source.dna).join(' ')}</div>
                <div>
                  Generation {source.dna.generation} · {source.dna.category} · DNA v{source.dna.algorithmVersion}
                </div>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {SOUND_PROFILES.map((p) => (
                <div key={p.id} className="card flex items-center gap-3 p-4" style={{ borderLeft: `6px solid ${p.color}` }}>
                  <PlayButton playKey={`cmp-${p.id}-${source.id}`} motif={source.dna} profileId={p.id} label={p.name} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-muted">No Sparks yet to compare.</p>
        )}
        <p className="text-xs text-muted">All sound is synthesised live in your browser with original motifs; no samples or external music services. Soundscapes are creative design choices, not official or scientific neighbourhood identities.</p>
      </section>
    </div>
  );
}
