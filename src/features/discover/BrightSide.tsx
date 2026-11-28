import { useState } from 'react';
import { useApp } from '../../lib/store';
import { CATEGORIES } from '../../lib/db';
import { StoryCard } from './StoryCard';
import { Empty, ErrorBox, PageHeader, formatDate } from '../../components/ui';
import { WithIcon } from '../../components/NavIcons';

export function BrightSide() {
  const { stories, newsUpdated, newsError } = useApp();
  const [cat, setCat] = useState<string | null>(null);
  const shown = cat ? stories.filter((s) => s.category === cat) : stories;
  const usedCats = CATEGORIES.filter((c) => stories.some((s) => s.category === c.id));
  const stale = newsUpdated ? Date.now() - Date.parse(newsUpdated) > 3 * 86400_000 : false;

  return (
    <div>
      <PageHeader kicker="BrightSide" title="There’s always a brighter side.">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-medium text-muted ring-1 ring-forest/10">
          <span className="relative flex h-2 w-2" aria-hidden>
            {!stale && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5E8C61] opacity-60 motion-reduce:animate-none" />}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${stale ? 'bg-gold' : 'bg-[#5E8C61]'}`} />
          </span>
          Last updated {formatDate(newsUpdated)}
          {stale && <span className="text-gold-2">· may be out of date</span>}
        </span>
      </PageHeader>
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
