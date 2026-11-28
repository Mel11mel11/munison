import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { backend, type PublicSpark } from '../../lib/db';
import { useApp } from '../../lib/store';
import { SparkCard } from '../../components/SparkCard';
import { Empty, PageHeader, Spinner } from '../../components/ui';
import { WithIcon } from '../../components/NavIcons';

// Shows one public Spark with its explicit ancestors and public children.
export function SparkPage() {
  const { id = '' } = useParams();
  const { sparks } = useApp();
  const [spark, setSpark] = useState<PublicSpark | null | undefined>(undefined);
  useEffect(() => {
    backend.getSpark(id).then(setSpark).catch(() => setSpark(null));
  }, [id]);
  if (spark === undefined) return <Spinner />;
  if (!spark) return <Empty icon="compass" title="This Spark isn’t available">It may be private, removed or under review.</Empty>;

  const byId = new Map(sparks.map((s) => [s.id, s]));
  const ancestors: PublicSpark[] = [];
  let cur = spark.parentId ? byId.get(spark.parentId) : undefined;
  while (cur && ancestors.length < 10) {
    ancestors.unshift(cur);
    cur = cur.parentId ? byId.get(cur.parentId) : undefined;
  }
  const children = sparks.filter((s) => s.parentId === spark.id);

  return (
    <div className="space-y-4">
      <PageHeader back="/map" kicker="Ripple Effect" title="Every spark can create a ripple." />
      {ancestors.length > 0 && <p className="label">Inspired by</p>}
      {ancestors.map((a) => (
        <div key={a.id} className="opacity-80">
          <SparkCard spark={a} compact showInspire={false} />
        </div>
      ))}
      {spark.parentId && !ancestors.length && <p className="text-xs text-muted">Linked to an earlier Spark that isn’t public.</p>}
      <div className="ring-2 ring-gold rounded-3xl">
        <SparkCard spark={spark} />
      </div>
      <p className="label pt-2">{children.length ? `Inspired ${children.length} more` : 'No linked Sparks yet'}</p>
      {children.map((c) => (
        <SparkCard key={c.id} spark={c} compact />
      ))}
      <Link to={`/spread/spark?parent=${spark.id}`} className="btn-gold w-full"><WithIcon icon="spread">This inspired me</WithIcon></Link>
    </div>
  );
}
