import { useParams } from 'react-router-dom';
import { useApp, errorMessage } from '../../lib/store';
import { backend } from '../../lib/db';
import { placeLabel } from '../../lib/geo/places';
import { AiBadge, Empty, PageHeader, formatDate } from '../../components/ui';
import { MissionCard } from '../missions/MissionCard';
import { categoryMeta } from './StoryCard';
import { WithIcon } from '../../components/NavIcons';

export function StoryDetail() {
  const { id } = useParams();
  const { stories, completed, toast } = useApp();
  const story = stories.find((s) => s.id === id);
  if (!story) return <Empty icon="compass" title="Story not found">It may have been removed from the feed.</Empty>;
  const cat = categoryMeta(story.category);
  const place = story.districtCode ? placeLabel({ districtCode: story.districtCode }) : story.placeHint;

  return (
    <div className="space-y-5">
      <PageHeader back="/brightside" kicker={cat.label} title={story.title} />
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap gap-2 text-xs text-muted">
          <span>Published {formatDate(story.publishedAt)}</span>
          <span>· Retrieved {formatDate(story.fetchedAt)}</span>
          {place && <span>· <WithIcon icon="pulse">{place}</WithIcon></span>}
          {story.aiSummary && <AiBadge />}
        </div>
        {story.originalTitle && (
          <p className="text-xs text-muted">
            Original title: <span lang="de" className="italic">{story.originalTitle}</span>
          </p>
        )}
        <p className="text-ink">{story.summary}</p>
        <blockquote className="border-l-4 border-gold pl-3 text-sm text-muted italic">
          “{story.evidence}”
          <span className="mt-1 block text-xs not-italic">Excerpt from the original article (German)</span>
        </blockquote>
        <div className="flex flex-wrap items-center gap-3">
          <a href={story.canonicalUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
            <WithIcon icon="link">Open original source</WithIcon>
          </a>
          <span className="text-xs text-muted">{story.publisher}</span>
        </div>
        <button
          className="text-xs text-muted underline"
          onClick={async () => {
            try {
              await backend.report('news', story.id, 'reported from story detail');
              toast('Thanks, we’ll take a look.');
            } catch (e) {
              toast(errorMessage(e), 'error');
            }
          }}
        >
          Report a problem with this story
        </button>
      </div>
      {story.mission && (
        <section>
          <h2 className="mb-2 font-display text-xl font-bold text-forest">Daily Good for this story</h2>
          <MissionCard mission={story.mission} done={completed.has(story.mission.id)} />
        </section>
      )}
    </div>
  );
}
