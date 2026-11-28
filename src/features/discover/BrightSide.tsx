import { useState } from 'react';
import { useApp } from '../../lib/store';
import { CATEGORIES } from '../../lib/db';
import { StoryCard } from './StoryCard';
import { Empty, ErrorBox, PageHeader, formatDate } from '../../components/ui';
import { WithIcon } from '../../components/NavIcons';

export function BrightSide() {
  const { stories, newsUpdated, newsError, mode } = useApp();
  const [cat, setCat] = useState<string | null>(null);
  const shown = cat ? stories.filter((s) => s.category === cat) : stories;
  const usedCats = CATEGORIES.filter((c) => stories.some((s) => s.category === c.id));
  const stale = newsUpdated ? Date.now() - Date.parse(newsUpdated) > 3 * 86400_000 : false;

  return (
    <div>
      <PageHeader kicker="BrightSide" title="There’s always a brighter side.">
        Real, sourced positive stories from Munich, picked by the Positivity Radar. Every card links to the original.
      </PageHeader>
      <div className="mb-4 rounded-2xl bg-sky/10 p-3 text-xs text-ink/80 ring-1 ring-sky/20">
        {mode === 'local' || stories.every((s) => s.source === 'verified_cache') ? 'Verified cached stories' : 'Live Positivity Radar feed'} · last updated {formatDate(newsUpdated)}
        {stale && ' · this feed may be out of date'}. Summaries and missions are AI-assisted and checked against the source; open the original for full details.
      </div>
      {newsError && <ErrorBox message={`Couldn’t refresh news: ${newsError}`} onRetry={() => location.reload()} />}
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        <button className="chip" aria-pressed={cat === null} onClick={() => setCat(null)}>
          All
        </button>
        {usedCats.map((c) => (
          <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
            <WithIcon icon={c.icon}>{c.label}</WithIcon>
          </button>
        ))}
      </div>
      <div className="space-y-4">
        {shown.length ? shown.map((s) => <StoryCard key={s.id} story={s} />) : <Empty icon="discover" title="No stories here yet">Try another category.</Empty>}
      </div>
    </div>
  );
}
