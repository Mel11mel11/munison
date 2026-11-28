import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { backend, CATEGORIES, EMOTIONS, SPARK_KINDS, type PublicSpark, type SparkKind } from '../../lib/db';
import { moderateText, MAX_TEXT } from '../../lib/moderation';
import { useApp, errorMessage } from '../../lib/store';
import { PlacePicker } from '../../components/PlacePicker';
import { MotifViz, PlayButton } from '../../components/MotifPlayer';
import { ErrorBox } from '../../components/ui';
import { getProfile } from '../../data/soundscapes';
import { buildSpark, type PlaceChoice } from './compose';
import type { Category, Emotion, HappinessDNA } from '../music/dna';
import { Icon, WithIcon } from '../../components/NavIcons';

interface Props {
  initialKind?: SparkKind;
  missionId?: string | null;
  parent?: { id: string; dna: HappinessDNA; text: string } | null;
  initialPlace?: PlaceChoice | null;
  allowPrivate?: boolean;
  onDone?: (s: PublicSpark) => void;
}

export function SparkComposer({ initialKind = 'helped', missionId = null, parent = null, initialPlace = null, allowPrivate = false, onDone }: Props) {
  const { refreshSparks, refreshMissions, toast } = useApp();
  // One id per draft keeps the previewed motif identical to the published one and makes retries idempotent.
  const [draftId] = useState(() => crypto.randomUUID());
  const [kind, setKind] = useState<SparkKind>(initialKind);
  const [category, setCategory] = useState<Category>(SPARK_KINDS.find((k) => k.id === initialKind)?.category ?? 'kindness');
  const [emotion, setEmotion] = useState<Emotion | null>(null);
  const [text, setText] = useState('');
  const [place, setPlace] = useState<PlaceChoice | null>(initialPlace);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<PublicSpark | null>(null);

  const preview = useMemo(() => buildSpark({ id: draftId, kind, category, text: text || '…', emotion, visibility, place, parent, missionId }), [draftId, kind, category, text, emotion, visibility, place, parent, missionId]);
  const profile = getProfile(preview.dna.profileId);
  const check = text ? moderateText(text) : null;
  const needsPlace = visibility === 'public' && !place;

  async function submit() {
    setError(null);
    const m = moderateText(text);
    if (!m.ok) return setError(m.reason);
    if (needsPlace) return setError('Choose a public place so your Spark can appear on CityPulse.');
    if (visibility === 'public' && !consent) return setError('Please confirm that this Spark can be shown publicly.');
    setBusy(true);
    try {
      const s = await backend.createSpark({ ...preview, text: m.text });
      setPublished(s);
      await Promise.all([refreshSparks(), missionId ? refreshMissions() : Promise.resolve()]);
      toast(visibility === 'public' ? 'Your Spark is on the map ✨' : 'Saved privately ✨');
      onDone?.(s);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (published)
    return (
      <div className="card space-y-4 p-5 text-center">
        <div className="relative mx-auto grid h-24 w-24 place-items-center">
          <span className="ripple-ring absolute inset-0 rounded-full bg-gold/40" aria-hidden />
          <span className="relative grid h-14 w-14 place-items-center rounded-full bg-gold text-forest-2"><Icon name="spread" className="h-7 w-7" /></span>
        </div>
        <h2 className="font-display text-2xl font-bold text-forest">Every kindness starts with a spark.</h2>
        <p className="text-sm text-muted">This is your Spark’s Happiness DNA{published.dna.generation > 0 ? `, carrying ${published.dna.generation === 1 ? 'its parent’s' : 'its ancestors’'} opening notes` : ''}.</p>
        <div className="flex items-center justify-center gap-4">
          <PlayButton playKey={`spark-${published.id}`} motif={published.dna} profileId={published.dna.profileId} size="lg" />
          <MotifViz motif={published.dna.motif} durations={published.dna.durations} color={profile.color} highlight={published.dna.generation > 0 ? Math.min(4, published.dna.motif.length - 1) : 0} />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {published.lat !== null && (
            <Link to={`/map?focus=${published.id}`} className="btn-primary">
              See it on CityPulse
            </Link>
          )}
          <Link to={`/spread/pass?spark=${published.id}`} className="btn-ghost">
            Pass it on with a QR
          </Link>
          <Link to="/me" className="btn-ghost">
            My Ripple
          </Link>
        </div>
      </div>
    );

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {parent && (
        <div className="rounded-2xl bg-gold/10 p-3 text-sm ring-1 ring-gold/30">
          <span className="font-semibold text-gold-2">Inspired by:</span> “{parent.text}”
          <p className="mt-1 text-xs text-muted">Your Spark will be linked to it in the Ripple Effect and inherit its opening notes.</p>
        </div>
      )}
      <fieldset>
        <legend className="label">What happened?</legend>
        <div className="flex flex-wrap gap-2">
          {SPARK_KINDS.filter((k) => k.id !== 'mission' || missionId).map((k) => (
            <button
              type="button"
              key={k.id}
              className="chip"
              aria-pressed={kind === k.id}
              onClick={() => {
                setKind(k.id);
                setCategory(k.category);
              }}
            >
              <WithIcon icon={k.icon}>{k.label}</WithIcon>
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="spark-text">
          Tell it in a sentence
        </label>
        <textarea id="spark-text" className="input min-h-28" maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Helped someone carry groceries up the stairs." />
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>{check && !check.ok ? <span className="text-rose">{check.reason}</span> : 'No names of strangers, addresses, faces or contact details.'}</span>
          <span>
            {text.length}/{MAX_TEXT}
          </span>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="spark-cat">
            Category
          </label>
          <select id="spark-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="label">How did it feel? (optional)</span>
          <div className="flex flex-wrap gap-1.5">
            {EMOTIONS.map((em) => (
              <button type="button" key={em.id} className="chip" aria-pressed={emotion === em.id} onClick={() => setEmotion(emotion === em.id ? null : em.id)}>
                {em.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {allowPrivate && (
        <fieldset>
          <legend className="label">Who can see it?</legend>
          <div className="flex gap-2">
            <button type="button" className="chip" aria-pressed={visibility === 'public'} onClick={() => setVisibility('public')}>
              <WithIcon icon="globe">Public on CityPulse</WithIcon>
            </button>
            <button type="button" className="chip" aria-pressed={visibility === 'private'} onClick={() => setVisibility('private')}>
              <WithIcon icon="lock">Only me</WithIcon>
            </button>
          </div>
        </fieldset>
      )}
      <div>
        <span className="label">{visibility === 'public' ? 'Public place' : 'Place (optional, sets the sound)'}</span>
        <PlacePicker value={place} onChange={setPlace} />
      </div>

      <div className="card p-4">
        <p className="label">Preview</p>
        <p className="text-ink">{text || <span className="text-muted">Your words appear here.</span>}</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <PlayButton playKey={`preview-${draftId}`} motif={preview.dna} profileId={preview.dna.profileId} label="Your Happiness DNA" />
          <MotifViz motif={preview.dna.motif} durations={preview.dna.durations} color={profile.color} highlight={parent ? Math.min(4, preview.dna.motif.length - 1) : 0} />
        </div>
      </div>

      {visibility === 'public' && (
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-forest" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I agree this Spark is shown publicly on the map (text, approximate place, time). It’s labelled community-reported; no proof is needed. I can delete it later.</span>
        </label>
      )}
      {error && <ErrorBox message={error} />}
      <button type="submit" className="btn-primary w-full" disabled={busy || !text}>
        {busy ? 'Lighting your Spark…' : visibility === 'public' ? <WithIcon icon="spread">Leave a Spark</WithIcon> : <WithIcon icon="lock">Save privately</WithIcon>}
      </button>
    </form>
  );
}
