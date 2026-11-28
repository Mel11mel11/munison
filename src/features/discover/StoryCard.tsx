import { Link } from 'react-router-dom';
import type { NewsStory } from '../../lib/db';
import { CATEGORIES } from '../../lib/db';
import { placeLabel } from '../../lib/geo/places';
import { AiBadge, formatDate } from '../../components/ui';
import { WithIcon } from '../../components/NavIcons';

export function categoryMeta(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function StoryCard({ story }: { story: NewsStory }) {
  const cat = categoryMeta(story.category);
  const place = story.districtCode ? placeLabel({ districtCode: story.districtCode }) : story.placeHint;
  return (
    <article className="card overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-gold via-rose to-sky" aria-hidden />
      <div className="p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-semibold text-forest">
            <WithIcon icon={cat.icon}>{cat.label}</WithIcon>
          </span>
          {place && <span>· <WithIcon icon="pulse">{place}</WithIcon></span>}
          <span>· {formatDate(story.publishedAt)}</span>
          {story.aiSummary && <AiBadge />}
        </div>
        <h3 className="font-display text-xl leading-snug font-bold text-forest">
          <Link to={`/brightside/${story.id}`} className="hover:underline">
            {story.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm text-ink/80">{story.summary}</p>
        <p className="mt-2 text-xs text-muted">
          Source: {story.publisher}
          {story.originalTitle && ' · title translated from German'}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {story.mission && (
            <Link to={`/mission/${story.mission.id}`} className="btn-primary px-4 py-2.5">
              <WithIcon icon="heart">Do a little good</WithIcon>
            </Link>
          )}
          <Link to={`/brightside/${story.id}`} className="btn-ghost px-4 py-2.5">
            Read more
          </Link>
        </div>
      </div>
    </article>
  );
}
