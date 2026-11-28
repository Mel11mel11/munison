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
import { buzz } from '../../lib/haptics';

const LAST_PLACE_KEY = 'munison-last-place';

// One concrete example per kind, so the empty field always shows what a Spark can sound like.
const KIND_EXAMPLE: Partial<Record<SparkKind, string>> = {
  helped: 'Helped someone carry groceries up the stairs.',
  smiled: 'A stranger held the door and smiled at me.',
  moment: 'Morning fog over the Isar, joggers waving to each other.',
  gratitude: 'Grateful for the bus driver who waited for me.',
  place: 'Found a quiet courtyard bench, perfect for reading.',
  mission: 'Did today’s Daily Good and it made my day.',
  other: 'Street musicians let kids play their tambourine.',
};

export const shorten = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
function readLastPlace(): PlaceChoice | null {
  try {
    const raw = localStorage.getItem(LAST_PLACE_KEY);
    return raw ? (JSON.parse(raw) as PlaceChoice) : null;
  } catch {
    return null;
  }
}

interface Props {
  initialKind?: SparkKind;
  missionId?: string | null;
  parent?: { id: string; dna: HappinessDNA; text: string } | null;
  initialPlace?: PlaceChoice | null;
  allowPrivate?: boolean;
  suggestions?: string[];
  onDone?: (s: PublicSpark) => void;
}

export function SparkComposer({ initialKind = 'helped', missionId = null, parent = null, initialPlace = null, allowPrivate = false, suggestions, onDone }: Props) {
  const { refreshSparks, refreshMissions, toast } = useApp();
  // One id per draft keeps the previewed motif identical to the published one and makes retries idempotent.
  const [draftId] = useState(() => crypto.randomUUID());
  const [kind, setKind] = useState<SparkKind>(initialKind);
  const [category, setCategory] = useState<Category>(SPARK_KINDS.find((k) => k.id === initialKind)?.category ?? 'kindness');
  const [emotion, setEmotion] = useState<Emotion | null>(null);
  const [text, setText] = useState('');
  // Most people share from the same few places, so the last one is offered again.
  const [place, setPlace] = useState<PlaceChoice | null>(() => initialPlace ?? readLastPlace());
  const [showMore, setShowMore] = useState(false);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<PublicSpark | null>(null);

  const preview = useMemo(() => buildSpark({ id: draftId, kind, category, text: text || '…', emotion, visibility, place, parent, missionId }), [draftId, kind, category, text, emotion, visibility, place, parent, missionId]);
  const profile = getProfile(preview.dna.profileId);
  const check = text ? moderateText(text) : null;
  // Examples from where the person came from (a mission, a story, an inspiring Spark), then one for the chosen kind.
  const ideas = useMemo(() => {
    const fromParent = parent ? [`Passed the joy on after “${shorten(parent.text, 50)}”.`, 'This Spark inspired me to do something kind today.'] : [];
    const list = [...(suggestions ?? []), ...fromParent, KIND_EXAMPLE[kind] ?? KIND_EXAMPLE.other!];
    return [...new Set(list.map((t) => t.slice(0, MAX_TEXT)))].slice(0, 3);
  }, [suggestions, parent, kind]);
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
      buzz([20, 40, 30]);
      if (place) {
        try {
          localStorage.setItem(LAST_PLACE_KEY, JSON.stringify(place));
        } catch {
          /* not remembered this time */
        }
      }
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

  const missing = !text.trim() ? 'Write a sentence first' : needsPlace ? 'Choose a place' : visibility === 'public' && !consent ? 'Tick “show publicly” to share' : null;
  const kinds = SPARK_KINDS.filter((k) => k.id !== 'mission' || missionId);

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
          <p className="mt-1 text-xs text-muted">Your Spark will be linked to it and carry its opening notes.</p>
        </div>
      )}

      <section className="space-y-3">
        <label className="block font-display text-xl font-bold text-forest" htmlFor="spark-text">
          What good thing happened?
        </label>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Kind of Spark">
          {kinds.map((k) => (
            <button
              type="button"
              key={k.id}
              className="chip shrink-0"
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
        <textarea
          id="spark-text"
          className="input min-h-28 text-lg"
          maxLength={MAX_TEXT}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`e.g. ${ideas[0]}`}
          autoFocus
        />
        {!text && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Suggestions">
            <span className="text-xs font-semibold text-muted">Tap to use:</span>
            {ideas.map((t) => (
              <button key={t} type="button" className="rounded-full bg-gold/15 px-3 py-1.5 text-left text-xs font-medium text-forest ring-1 ring-gold/30 transition hover:bg-gold/25" onClick={() => setText(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
        <div className="flex justify-between gap-3 text-xs text-muted">
          <span>{check && !check.ok ? <span className="text-rose">{check.reason}</span> : 'No names, faces, addresses or contact details.'}</span>
          <span className={text.length > MAX_TEXT - 30 ? 'text-rose' : ''}>
            {text.length}/{MAX_TEXT}
          </span>
        </div>
      </section>

      <section className="space-y-2">
        <span className="block font-display text-xl font-bold text-forest">{visibility === 'public' ? 'Where?' : 'Where? (optional)'}</span>
        {allowPrivate && (
          <div className="flex rounded-full bg-forest/5 p-1" role="group" aria-label="Who can see it">
            {(['public', 'private'] as const).map((v) => (
              <button key={v} type="button" className={`flex-1 rounded-full px-3 py-2 text-sm font-semibold transition ${visibility === v ? 'bg-forest text-cream shadow' : 'text-forest'}`} aria-pressed={visibility === v} onClick={() => setVisibility(v)}>
                <WithIcon icon={v === 'public' ? 'globe' : 'lock'}>{v === 'public' ? 'On the map' : 'Only me'}</WithIcon>
              </button>
            ))}
          </div>
        )}
        <PlacePicker value={place} onChange={setPlace} />
      </section>

      <section>
        <button type="button" className="flex w-full items-center justify-between rounded-2xl bg-forest/5 px-4 py-3 text-left text-sm font-semibold text-forest" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>
          <span>More details (optional)</span>
          <span className={`transition ${showMore ? 'rotate-90' : ''}`}>
            <Icon name="arrow" className="h-4 w-4" />
          </span>
        </button>
        {showMore && (
          <div className="sheet-in mt-3 grid gap-4 sm:grid-cols-2">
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
              <span className="label">How did it feel?</span>
              <div className="flex flex-wrap gap-1.5">
                {EMOTIONS.map((em) => (
                  <button type="button" key={em.id} className="chip" aria-pressed={emotion === em.id} onClick={() => setEmotion(emotion === em.id ? null : em.id)}>
                    {em.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-muted">Changes how your melody is played.</p>
            </div>
          </div>
        )}
      </section>

      {visibility === 'public' && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/70 p-3 text-sm ring-1 ring-forest/10">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-forest" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            <strong className="text-forest">Show publicly on the map.</strong> Text, rough place and time, never your name. You can delete it anytime.
          </span>
        </label>
      )}
      {error && <ErrorBox message={error} />}

      {/* Sticky action bar: hear the melody and share, always in reach on a phone. */}
      <div className="glass sticky bottom-[calc(5.75rem+var(--safe-bottom))] z-10 -mx-1 flex items-center gap-3 rounded-3xl p-2 md:bottom-4">
        <PlayButton playKey={`preview-${draftId}`} motif={preview.dna} profileId={preview.dna.profileId} size="md" />
        <div className="hidden min-w-0 flex-1 sm:block">
          <MotifViz motif={preview.dna.motif} durations={preview.dna.durations} color={profile.color} highlight={parent ? Math.min(4, preview.dna.motif.length - 1) : 0} />
        </div>
        <button type="submit" className="btn-primary flex-1 sm:flex-none" disabled={busy || !!missing}>
          {busy ? 'Lighting your Spark…' : missing ? missing : visibility === 'public' ? <WithIcon icon="spread">Leave a Spark</WithIcon> : <WithIcon icon="lock">Save privately</WithIcon>}
        </button>
      </div>
    </form>
  );
}
