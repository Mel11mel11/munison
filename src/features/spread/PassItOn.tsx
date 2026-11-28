import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { backend, publicOrigin, CATEGORIES, type PublicSpark } from '../../lib/db';
import { moderateText, MAX_TEXT } from '../../lib/moderation';
import { useApp, errorMessage } from '../../lib/store';
import { ErrorBox, PageHeader, formatDate } from '../../components/ui';
import { MotifViz, PlayButton } from '../../components/MotifPlayer';
import { buildSpark } from './compose';
import type { Category } from '../music/dna';
import { WithIcon } from '../../components/NavIcons';
import { buzz } from '../../lib/haptics';

export function PassItOn() {
  const { toast } = useApp();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'new' | 'existing'>(params.get('spark') ? 'existing' : 'new');
  const [mine, setMine] = useState<PublicSpark[]>([]);
  const [sparkId, setSparkId] = useState<string>(params.get('spark') ?? '');
  const [draftId] = useState(() => crypto.randomUUID());
  const [text, setText] = useState('');
  const [category, setCategory] = useState<Category>('kindness');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gift, setGift] = useState<{ token: string; giftId: string; expiresAt: string } | null>(null);
  const [revoked, setRevoked] = useState(false);

  useEffect(() => {
    backend.myRipple().then((r) => setMine(r.sparks.filter((s) => s.text))).catch(() => setMine([]));
  }, []);

  const spark = useMemo(() => buildSpark({ id: draftId, kind: 'message', category, text: text || '…', emotion: null, visibility: 'private', place: null }), [draftId, category, text]);
  const link = gift ? `${publicOrigin()}/gift/${gift.token}` : '';

  async function create() {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'new') {
        const m = moderateText(text);
        if (!m.ok) throw new Error(m.reason);
        setGift(await backend.createQrGift({ spark: { ...spark, text: m.text } }));
        buzz(25);
      } else {
        if (!sparkId) throw new Error('Choose one of your Sparks first.');
        setGift(await backend.createQrGift({ sparkId }));
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: 'A little gift from MUNISON', text: 'Someone passed a bit of happiness on to you.', url: link });
      else {
        await navigator.clipboard.writeText(link);
        toast('Link copied');
      }
    } catch {
      /* user closed the share sheet */
    }
  }

  if (gift)
    return (
      <div className="space-y-5">
        <PageHeader back="/spread" kicker="Pass It On" title="Your gift is ready." />
        <div className="card flex flex-col items-center gap-4 p-6 text-center">
          {revoked ? (
            <p className="text-muted">This gift was revoked. The QR code no longer works.</p>
          ) : (
            <>
              <div className="rounded-3xl bg-white p-4 ring-1 ring-forest/10">
                <QRCodeSVG value={link} size={220} fgColor="#294D40" level="M" marginSize={1} title="Pass It On QR code" />
              </div>
              <p className="text-sm text-muted">Let them scan it with their phone camera. It opens in the browser; no app or account needed.</p>
              <div className="flex w-full max-w-md items-center gap-2">
                <input readOnly value={link} className="input text-xs" aria-label="Gift link" onFocus={(e) => e.currentTarget.select()} />
                <button className="btn-ghost shrink-0" onClick={async () => { await navigator.clipboard?.writeText(link); toast('Link copied'); }}>Copy</button>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button className="btn-primary" onClick={share}>Share link</button>
                <button
                  className="btn-ghost"
                  onClick={async () => {
                    try {
                      await backend.revokeGift(gift.giftId);
                      setRevoked(true);
                    } catch (e) {
                      toast(errorMessage(e), 'error');
                    }
                  }}
                >
                  Revoke
                </button>
              </div>
              <p className="text-xs text-muted">One person can claim it. Expires {formatDate(gift.expiresAt)}. The code only holds a random token, never your text, ID or location.</p>
              {link.startsWith('http://') && !link.includes('localhost') && <p className="text-xs text-rose">This link isn’t HTTPS. For phone-to-phone demos, use the deployed HTTPS URL.</p>}
            </>
          )}
        </div>
      </div>
    );

  return (
    <div className="space-y-5">
      <PageHeader back="/spread" kicker="Pass It On" title="Hand someone a little joy.">
        Create a gift and show its QR code, or send the link. Optional, never an obligation after a kind act.
      </PageHeader>
      <div className="flex gap-2">
        <button className="chip" aria-pressed={mode === 'new'} onClick={() => setMode('new')}><WithIcon icon="pencil">New message</WithIcon></button>
        <button className="chip" aria-pressed={mode === 'existing'} onClick={() => setMode('existing')} disabled={!mine.length}><WithIcon icon="spread">One of my Sparks</WithIcon></button>
      </div>
      {mode === 'new' ? (
        <>
          <div>
            <label className="label" htmlFor="qr-text">Your message</label>
            <textarea id="qr-text" className="input min-h-32 font-display text-lg" maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} placeholder="Thank you for…" />
          </div>
          <select className="input" aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
          <div className="card flex flex-wrap items-center gap-4 p-4">
            <PlayButton playKey={`preview-${draftId}`} motif={spark.dna} profileId={spark.dna.profileId} label="Gift melody" />
            <MotifViz motif={spark.dna.motif} durations={spark.dna.durations} />
          </div>
        </>
      ) : (
        <div className="space-y-2">
          {mine.map((s) => (
            <label key={s.id} className={`card flex cursor-pointer items-center gap-3 p-3 ${sparkId === s.id ? 'ring-2 ring-gold' : ''}`}>
              <input type="radio" name="spark" className="accent-forest" checked={sparkId === s.id} onChange={() => setSparkId(s.id)} />
              <span className="line-clamp-2 text-sm">{s.text || '(deleted)'}</span>
            </label>
          ))}
        </div>
      )}
      {error && <ErrorBox message={error} />}
      <button className="btn-primary w-full" disabled={busy || (mode === 'new' ? !text : !sparkId)} onClick={create}>
        {busy ? 'Wrapping your gift…' : <WithIcon icon="qr">Create QR gift</WithIcon>}
      </button>
    </div>
  );
}
