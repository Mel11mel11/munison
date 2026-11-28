import { Link } from 'react-router-dom';
import type { PublicSpark } from '../lib/db';
import { SPARK_KINDS } from '../lib/db';
import { placeLabel } from '../lib/geo/places';
import { getProfile } from '../data/soundscapes';
import { CommunityBadge, DemoBadge, timeAgo } from './ui';
import { MotifViz, PlayButton } from './MotifPlayer';
import { WithIcon, type IconName } from './NavIcons';

export function kindMeta(kind: string) {
  return SPARK_KINDS.find((k) => k.id === kind) ?? { id: kind, label: 'Kind words', icon: 'mail' as IconName, category: 'kindness' as const };
}

export function SparkCard({ spark, compact = false, showInspire = true }: { spark: PublicSpark; compact?: boolean; showInspire?: boolean }) {
  const meta = kindMeta(spark.kind);
  const profile = getProfile(spark.dna.profileId);
  return (
    <article className="card p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="font-semibold text-forest">
          <WithIcon icon={meta.icon}>{meta.label}</WithIcon>
        </span>
        <span>· {placeLabel(spark)}</span>
        <span>· {timeAgo(spark.createdAt)}</span>
        {spark.isDemo ? <DemoBadge /> : <CommunityBadge />}
        {spark.isMine && <span className="rounded-full bg-forest/10 px-2 py-0.5 font-semibold text-forest">Yours</span>}
        {spark.dna.generation > 0 && <span className="rounded-full bg-gold/15 px-2 py-0.5 font-semibold text-gold-2">Ripple · gen {spark.dna.generation}</span>}
      </div>
      <p className={`text-ink ${compact ? 'line-clamp-2 text-sm' : 'text-base'}`}>{spark.text}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <PlayButton playKey={`spark-${spark.id}`} motif={spark.dna} profileId={spark.dna.profileId} size="sm" />
        <div className="min-w-0 flex-1">
          <MotifViz motif={spark.dna.motif} durations={spark.dna.durations} color={profile.color} />
          <div className="truncate text-[11px] text-muted">
            {profile.name} soundscape
          </div>
        </div>
        {showInspire && (
          <Link to={`/spread/spark?parent=${spark.id}`} className="btn-ghost px-3 py-2 text-xs">
            <WithIcon icon="spread">Inspired me</WithIcon>
          </Link>
        )}
      </div>
    </article>
  );
}
