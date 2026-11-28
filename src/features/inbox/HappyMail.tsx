import { useState } from 'react';
import { Link } from 'react-router-dom';
import { backend, REACTIONS, type InboxGift, type ReactionType } from '../../lib/db';
import { useApp, errorMessage } from '../../lib/store';
import { DemoBadge, Empty, ErrorBox, PageHeader, Sheet, timeAgo } from '../../components/ui';
import { MotifViz, PlayButton } from '../../components/MotifPlayer';
import { playMotif } from '../music/engine';
import { moderateText } from '../../lib/moderation';
import { Icon, WithIcon } from '../../components/NavIcons';
import { buzz } from '../../lib/haptics';

const DISMISSED_KEY = 'munison-dismissed';
function loadDismissed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}

export function HappyMail() {
  const { inbox, refreshInbox, toast } = useApp();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);
  const [open, setOpen] = useState<InboxGift | null>(null);
  const [dismissed, setDismissed] = useState(loadDismissed);
  const shown = inbox.filter((g) => !dismissed.has(g.giftId));

  async function surprise() {
    setOpening(true);
    setError(null);
    setEmpty(false);
    try {
      const g = await backend.claimRandomGift();
      if (!g) setEmpty(true);
      else {
        await refreshInbox();
        openGift(g);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setOpening(false);
    }
  }

  function openGift(g: InboxGift) {
    setOpen(g);
    void playMotif(`gift-${g.giftId}`, g.dna, g.dna.profileId);
    if (!g.readAt) void backend.markRead(g.giftId).then(refreshInbox);
  }

  function dismiss(id: string) {
    const next = new Set(dismissed).add(id);
    setDismissed(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify([...next]));
    } catch {
      /* dismiss stays for this visit only */
    }
    setOpen(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader kicker="Happy Mail" title="Something kind is waiting.">
        Anonymous messages from Dear Stranger and gifts you claimed with Pass It On.
      </PageHeader>
      <button className="card relative flex w-full items-center gap-4 overflow-hidden p-5 text-left transition hover:-translate-y-0.5" onClick={surprise} disabled={opening}>
        <span className="relative grid h-16 w-16 shrink-0 place-items-center">
          <span className="ripple-ring absolute inset-0 rounded-full bg-rose/30" aria-hidden />
          <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-rose/20 text-forest"><Icon name="gift" className="h-7 w-7" /></span>
        </span>
        <span>
          <span className="block font-display text-xl font-bold text-forest">{opening ? 'Finding a message…' : 'Open a surprise'}</span>
          <span className="text-sm text-muted">Receive a kind word from a stranger in Munich.</span>
        </span>
      </button>
      {empty && (
        <Empty icon="mail" title="No new messages right now">
          Nobody’s waiting in the queue at the moment. Check back later, or <Link className="font-semibold underline" to="/spread/stranger">write one for someone else</Link>.
        </Empty>
      )}
      {error && <ErrorBox message={error} onRetry={surprise} />}
      <div className="space-y-3">
        {shown.map((g) => (
          <button key={g.giftId} className={`card flex w-full items-center gap-3 p-4 text-left ${g.readAt ? '' : 'ring-2 ring-rose/40'}`} onClick={() => openGift(g)}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest/5 text-forest"><Icon name={g.channel === 'qr' ? 'qr' : 'mail'} className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                {g.channel === 'qr' ? 'Pass It On' : 'Dear Stranger'} · {timeAgo(g.claimedAt)} {!g.readAt && <strong className="text-rose">New</strong>}
                {g.isDemo && <DemoBadge>Demo message</DemoBadge>}
                {g.myReaction && <span>· You replied “{REACTIONS.find((r) => r.id === g.myReaction!.type)?.label}”</span>}
              </span>
              <span className="mt-0.5 block truncate text-ink">{g.text}</span>
            </span>
          </button>
        ))}
        {!shown.length && !empty && <p className="text-center text-sm text-muted">Your opened gifts will appear here.</p>}
      </div>
      {open && <GiftSheet gift={inbox.find((g) => g.giftId === open.giftId) ?? open} onClose={() => setOpen(null)} onDismiss={() => dismiss(open.giftId)} onChanged={refreshInbox} toast={toast} />}
    </div>
  );
}

function GiftSheet({ gift, onClose, onDismiss, onChanged, toast }: { gift: InboxGift; onClose: () => void; onDismiss: () => void; onChanged: () => Promise<void>; toast: (m: string, k?: 'ok' | 'error') => void }) {
  const [text, setText] = useState(gift.myReaction?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function react(type: ReactionType | null) {
    setErr(null);
    if (type && text.trim()) {
      const m = moderateText(text);
      if (!m.ok) return setErr(m.reason);
    }
    setBusy(true);
    try {
      await backend.react(gift.giftId, type, type ? text.trim() || null : null);
      if (type) buzz(25);
      await onChanged();
      toast(type ? 'SmileBack sent. They’ll see it, but not who you are.' : 'Reaction removed');
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open onClose={onClose} title={gift.channel === 'qr' ? 'A gift for you' : 'Dear Stranger…'}>
      <div className="space-y-5">
        {gift.isDemo && <DemoBadge>Demo message, seeded for the prototype</DemoBadge>}
        <p className="font-display text-2xl leading-snug text-forest">“{gift.text}”</p>
        <div className="flex items-center gap-4">
          <PlayButton playKey={`gift-${gift.giftId}`} motif={gift.dna} profileId={gift.dna.profileId} label="Listen" />
          <MotifViz motif={gift.dna.motif} durations={gift.dna.durations} />
        </div>
        <div>
          <p className="label">SmileBack (optional)</p>
          <div className="flex flex-wrap gap-2">
            {REACTIONS.map((r) => (
              <button key={r.id} className="chip" aria-pressed={gift.myReaction?.type === r.id} disabled={busy} onClick={() => react(r.id)}>
                <WithIcon icon={r.icon}>{r.label}</WithIcon>
              </button>
            ))}
          </div>
          <input className="input mt-2" maxLength={140} placeholder="Add a short note (optional, moderated)" value={text} onChange={(e) => setText(e.target.value)} />
          {gift.myReaction && (
            <button className="mt-2 text-xs text-muted underline" onClick={() => react(null)}>
              Remove my reaction
            </button>
          )}
          {err && <div className="mt-2"><ErrorBox message={err} /></div>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/spread/spark?parent=${gift.sparkId}`} className="btn-gold"><WithIcon icon="spread">Pass the joy on</WithIcon></Link>
          <button className="btn-ghost" onClick={onDismiss}>Dismiss</button>
          <button
            className="btn-ghost text-rose"
            onClick={async () => {
              try {
                await backend.report('gift', gift.giftId, 'reported by recipient');
                toast('Reported. Thank you for keeping MUNISON kind.');
                onDismiss();
              } catch (e) {
                toast(errorMessage(e), 'error');
              }
            }}
          >
            Report
          </button>
        </div>
      </div>
    </Sheet>
  );
}
