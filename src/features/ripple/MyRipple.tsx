import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { backend, REACTIONS, type MyRipple } from '../../lib/db';
import { useApp, errorMessage } from '../../lib/store';
import { DemoBadge, Empty, ErrorBox, PageHeader, Spinner, timeAgo } from '../../components/ui';
import { SparkCard } from '../../components/SparkCard';
import { placeLabel } from '../../lib/geo/places';
import { personaKey, resetLocalDemo } from '../../lib/db/local';
import { WithIcon } from '../../components/NavIcons';
import { MySongCard, mySongInput } from './MySong';

export function MyRipplePage() {
  const { mode, refreshSparks, inbox, toast, userId } = useApp();
  const [data, setData] = useState<MyRipple | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    backend.myRipple().then(setData).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(() => {
    load();
    return backend.subscribe(() => load());
  }, [load]);

  const songInput = useMemo(() => (data ? mySongInput(data, inbox) : null), [data, inbox]);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!data || !songInput) return <Spinner />;

  const stats = [
    { n: data.sparks.length, label: 'Sparks you shared' },
    { n: data.descendants.length, label: 'Linked Sparks they inspired' },
    { n: data.acceptedGifts, label: 'Gifts someone accepted' },
    { n: data.smileBacks, label: 'SmileBacks received' },
    { n: data.districts.length, label: 'Districts with your public Sparks' },
    { n: data.missionsCompleted, label: 'Daily Goods completed' },
  ];
  const persona = (() => {
    try {
      return sessionStorage.getItem(personaKey());
    } catch {
      return null;
    }
  })();

  return (
    <div className="space-y-6">
      <PageHeader kicker="My Ripple" title="See how far your kindness has travelled.">
        Counts only what really happened: your contributions, explicit links and actual replies. Not how many people you made happy.
      </PageHeader>

      <MySongCard input={songInput} />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <div className="font-display text-3xl font-bold text-forest">{s.n}</div>
            <div className="text-xs text-muted">{s.label}</div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-2 font-display text-xl font-bold text-forest">SmileBacks & gifts you sent</h2>
        {data.sentGifts.length ? (
          <ul className="space-y-2">
            {data.sentGifts.map((g) => (
              <li key={g.giftId} className="card p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <WithIcon icon={g.channel === 'qr' ? 'qr' : 'mail'}>{g.channel === 'qr' ? 'Pass It On' : 'Dear Stranger'}</WithIcon>
                  <span>· {timeAgo(g.createdAt)}</span>
                  <span className="rounded-full bg-forest/10 px-2 py-0.5 font-semibold text-forest">
                    {g.status === 'queued' ? (g.channel === 'qr' ? 'Waiting to be scanned' : 'Waiting for a reader') : g.status === 'claimed' ? 'Received' : g.status}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2">{g.text}</p>
                {g.reaction && (
                  <p className="mt-2 rounded-2xl bg-gold/15 p-2">
                    <WithIcon icon={REACTIONS.find((r) => r.id === g.reaction!.type)?.icon ?? 'smile'}><strong>{REACTIONS.find((r) => r.id === g.reaction!.type)?.label}</strong></WithIcon>
                    {g.reaction.text && <> · “{g.reaction.text}”</>} <span className="text-xs text-muted">(anonymous)</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon="mail" title="No gifts sent yet">
            <Link to="/spread" className="font-semibold underline">Make someone’s day</Link>
          </Empty>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-display text-xl font-bold text-forest">Ripple Effect</h2>
        {data.descendants.length ? (
          <ol className="relative space-y-3 border-l-2 border-dashed border-gold pl-5">
            {data.descendants.map((d) => (
              <li key={d.id} className="relative">
                <span className="absolute top-1.5 -left-[27px] h-3 w-3 rounded-full bg-gold" aria-hidden />
                <Link to={`/spark/${d.id}`} className="block text-sm">
                  <span className="text-xs text-muted">Gen {d.generation} · {placeLabel(d)} · {timeAgo(d.createdAt)}</span> {d.isDemo && <DemoBadge />}
                  <span className="block text-ink">{d.text}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">When someone taps “Inspired me” on one of your public Sparks, or passes a gift on with a linked Spark, it shows up here.</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-forest">Your Sparks</h2>
        {data.sparks.length ? (
          data.sparks.map((s) => (
            <div key={s.id} className="space-y-1">
              {s.text ? <SparkCard spark={s} compact showInspire={false} /> : null}
              <div className="flex gap-3 pl-2 text-xs text-muted">
                <WithIcon icon={s.lat !== null ? 'globe' : 'lock'}>{s.lat !== null ? 'Public' : 'Private'}</WithIcon>
                <button
                  className="underline"
                  onClick={async () => {
                    if (!confirm('Delete this Spark? Its text and place are removed for everyone.')) return;
                    try {
                      await backend.deleteSpark(s.id);
                      toast('Spark deleted');
                      load();
                      void refreshSparks();
                    } catch (e) {
                      toast(errorMessage(e), 'error');
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <Empty icon="spread" title="No Sparks yet">
            <Link to="/spread/spark" className="font-semibold underline">Leave your first Spark</Link>
          </Empty>
        )}
      </section>

      <section className="card space-y-3 p-5 text-sm">
        <h2 className="font-display text-lg font-bold text-forest">Settings & privacy</h2>
        <p className="text-muted">
          You’re an anonymous guest{mode === 'supabase' ? ' (secure anonymous session)' : ''}. Received gifts: {data.receivedGifts}, in Happy Mail: {inbox.length}. <Link to="/about" className="underline">Privacy & sources</Link>
        </p>
        {mode === 'local' && (
          <div className="space-y-2 rounded-2xl bg-lavender/10 p-3">
            <p className="font-semibold text-lavender">Local demo mode</p>
            <p className="text-xs text-muted">
              Data is stored only in this browser. To demo two people on one computer, open a second tab and switch it to Guest B. Current: {persona ? persona : 'Guest A'} ({userId.slice(0, 14)}…)
            </p>
            <div className="flex flex-wrap gap-2">
              {['Guest A', 'Guest B'].map((p) => (
                <button
                  key={p}
                  className="chip"
                  aria-pressed={(persona ?? 'Guest A') === p}
                  onClick={() => {
                    if (p === 'Guest A') sessionStorage.removeItem(personaKey());
                    else sessionStorage.setItem(personaKey(), 'guest-demo-b');
                    location.reload();
                  }}
                >
                  {p}
                </button>
              ))}
              <button
                className="chip text-rose"
                onClick={() => {
                  if (!confirm('Reset all local demo data in this browser?')) return;
                  resetLocalDemo();
                  location.reload();
                }}
              >
                Reset demo data
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
