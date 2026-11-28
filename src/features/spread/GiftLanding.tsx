import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { backend, type QrGiftView } from '../../lib/db';
import { useApp, errorMessage } from '../../lib/store';
import { WaveMark, Wordmark } from '../../components/Brand';
import { ErrorBox, Spinner } from '../../components/ui';
import { MotifViz, PlayButton } from '../../components/MotifPlayer';
import { Icon, WithIcon, type IconName } from '../../components/NavIcons';
import { buzz } from '../../lib/haptics';

const MESSAGES: Record<string, { icon: IconName; title: string; body: string }> = {
  invalid: { icon: 'warn', title: 'This gift link doesn’t work', body: 'It may be mistyped or incomplete. Ask the sender to share the link again.' },
  expired: { icon: 'clock', title: 'This gift has expired', body: 'Pass It On gifts last seven days. The sender can create a new one.' },
  revoked: { icon: 'close', title: 'The sender took this gift back', body: 'It can no longer be opened.' },
  already_claimed: { icon: 'gift', title: 'Someone already opened this gift', body: 'Each Pass It On gift can be claimed by one person. There’s more joy waiting in MUNISON, though.' },
};

// Opens without installation or account: an anonymous session is created in the background.
export function GiftLanding() {
  const { token = '' } = useParams();
  const { ready, initError, refreshInbox } = useApp();
  const [view, setView] = useState<QrGiftView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready || initError) return;
    backend.viewQrGift(token).then(setView).catch((e) => setError(errorMessage(e)));
  }, [ready, initError, token]);

  async function claim() {
    setBusy(true);
    try {
      setView(await backend.claimQrGift(token));
      buzz([20, 40, 30]);
      await refreshInbox();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const content = view && 'text' in view ? view : null;
  return (
    <div className="min-h-full bg-gradient-to-b from-cream to-cream-2 px-4 py-6">
      <div className="mx-auto max-w-md space-y-5">
        <Link to="/" className="flex flex-col items-center gap-3 pt-2" aria-label="munison home">
          <WaveMark className="h-14 w-auto" />
          <Wordmark />
        </Link>
        {!ready ? (
          <Spinner label="Unwrapping…" />
        ) : initError || error ? (
          <ErrorBox message={initError ?? error!} onRetry={() => location.reload()} />
        ) : !view ? (
          <Spinner label="Unwrapping…" />
        ) : content ? (
          <div className="card space-y-5 p-6 text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-gold-2 uppercase">{view.state === 'own_gift' ? 'Your gift (preview)' : 'Someone passed this on to you'}</p>
            <p className="font-display text-2xl leading-snug text-forest">“{content.text}”</p>
            <div className="flex items-center justify-center gap-4">
              <PlayButton playKey={`gift-${token.slice(0, 8)}`} motif={content.dna} profileId={content.dna.profileId} size="lg" />
              <MotifViz motif={content.dna.motif} durations={content.dna.durations} />
            </div>
            {view.state === 'valid' && (
              <button className="btn-gold w-full" disabled={busy} onClick={claim}>
                {busy ? 'Claiming…' : <WithIcon icon="gift">Keep this gift</WithIcon>}
              </button>
            )}
            {view.state === 'own_gift' && <p className="text-sm text-muted">This is your own gift. Share the QR or link with someone else so they can claim it.</p>}
            {view.state === 'claimed_by_you' && (
              <div className="space-y-3">
                <p className="text-sm text-forest"><WithIcon icon="mail">It’s yours now and saved in your Happy Mail.</WithIcon></p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link to="/mail" className="btn-primary">Open Happy Mail</Link>
                  <Link to={`/spread/spark?parent=${view.sparkId}`} className="btn-ghost"><WithIcon icon="spread">Pass the joy on (linked Spark)</WithIcon></Link>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card space-y-3 p-6 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gold/15 text-forest"><Icon name={MESSAGES[view.state].icon} className="h-8 w-8" /></div>
            <h1 className="font-display text-2xl font-bold text-forest">{MESSAGES[view.state].title}</h1>
            <p className="text-sm text-muted">{MESSAGES[view.state].body}</p>
            <Link to="/" className="btn-primary">Discover MUNISON</Link>
          </div>
        )}
        <p className="text-center text-xs text-muted">MUNISON · Happiness is contagious. Pass it on. Hear it grow.</p>
      </div>
    </div>
  );
}
