import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { backend, CATEGORIES } from '../../lib/db';
import { moderateText, MAX_TEXT } from '../../lib/moderation';
import { useApp, errorMessage } from '../../lib/store';
import { ErrorBox, PageHeader } from '../../components/ui';
import { MotifViz, PlayButton } from '../../components/MotifPlayer';
import { buildSpark } from './compose';
import type { Category } from '../music/dna';
import { Icon, WithIcon } from '../../components/NavIcons';
import { buzz } from '../../lib/haptics';

const PROMPTS = ['You are doing better than you think.', 'Something small that made me smile today…', 'A wish for whoever reads this…'];

export function DearStranger() {
  const { toast } = useApp();
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const [text, setText] = useState('');
  const [category, setCategory] = useState<Category>('kindness');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const spark = useMemo(() => buildSpark({ id: draftId, kind: 'message', category, text: text || '…', emotion: null, visibility: 'private', place: null }), [draftId, category, text]);
  const check = text ? moderateText(text) : null;

  async function send() {
    const m = moderateText(text);
    if (!m.ok) return setError(m.reason);
    setBusy(true);
    setError(null);
    try {
      await backend.sendRandomGift({ ...spark, text: m.text });
      setSent(true);
      buzz([20, 40, 30]);
      toast('Your message is on its way 💌');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <div className="space-y-5">
        <PageHeader back="/spread" kicker="Dear Stranger" title="Sent into the city." />
        <div className="card space-y-3 p-6 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-rose/15 text-forest"><Icon name="mail" className="h-8 w-8" /></div>
          <p>Your message passed moderation and waits in the Happy Mail queue. The next person who opens Happy Mail will receive it, anonymously.</p>
          <p className="text-sm text-muted">If they send a SmileBack you’ll see it in My Ripple. You won’t see who they are, and they won’t see you.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn-gold" onClick={() => { setSent(false); setText(''); setDraftId(crypto.randomUUID()); }}>Write another</button>
            <Link to="/me" className="btn-ghost">My Ripple</Link>
          </div>
        </div>
      </div>
    );

  return (
    <div className="space-y-5">
      <PageHeader back="/spread" kicker="Dear Stranger" title="Write to someone you’ll never meet.">
        A random MUNISON user receives it in Happy Mail. No names, no contact, no location shared either way.
      </PageHeader>
      <div className="flex flex-wrap gap-2">
        {PROMPTS.map((p) => (
          <button key={p} type="button" className="chip" onClick={() => setText(p)}>
            {p}
          </button>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="stranger-text">Your message</label>
        <textarea id="stranger-text" className="input min-h-36 font-display text-lg" maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} placeholder="Dear Stranger, …" />
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{check && !check.ok ? <span className="text-rose">{check.reason}</span> : 'Kind, anonymous, no contact details.'}</span>
          <span>{text.length}/{MAX_TEXT}</span>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="stranger-cat">Mood of your message</label>
        <select id="stranger-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      </div>
      <div className="card flex flex-wrap items-center gap-4 p-4">
        <PlayButton playKey={`preview-${draftId}`} motif={spark.dna} profileId={spark.dna.profileId} label="It arrives with this melody" />
        <MotifViz motif={spark.dna.motif} durations={spark.dna.durations} />
      </div>
      {error && <ErrorBox message={error} />}
      <button className="btn-primary w-full" disabled={busy || !text} onClick={send}>
        {busy ? 'Sending…' : <WithIcon icon="mail">Send to a stranger</WithIcon>}
      </button>
      <p className="text-center text-xs text-muted">Sending doesn’t depend on receiving, and receiving doesn’t depend on giving.</p>
    </div>
  );
}
