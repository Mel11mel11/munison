import { Link } from 'react-router-dom';
import type { Mission } from '../../lib/db';
import { AiBadge } from '../../components/ui';
import { categoryMeta } from '../discover/StoryCard';
import { WithIcon } from '../../components/NavIcons';

export function MissionCard({ mission, done }: { mission: Mission; done: boolean }) {
  const cat = categoryMeta(mission.category);
  return (
    <article className="card relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-8 -bottom-8 h-32 w-32 rounded-full bg-gold/15" aria-hidden />
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="font-semibold text-forest">
          <WithIcon icon={cat.icon}>{cat.label}</WithIcon>
        </span>
        <span>· <WithIcon icon="clock">~{mission.estimatedMinutes} min</WithIcon></span>
        {mission.aiGenerated && <AiBadge>AI-suggested mission</AiBadge>}
        {done && <span className="rounded-full bg-forest px-2 py-0.5 font-semibold text-cream"><WithIcon icon="check">Done</WithIcon></span>}
      </div>
      <h3 className="font-display text-xl font-bold text-forest">{mission.title}</h3>
      <p className="mt-1 text-sm text-ink/80">{mission.description}</p>
      <div className="mt-4">
        <Link to={`/mission/${mission.id}`} className={done ? 'btn-ghost' : 'btn-gold'}>
          {done ? 'Open again' : <WithIcon icon="arrow">Small actions. Big ripples.</WithIcon>}
        </Link>
      </div>
    </article>
  );
}
