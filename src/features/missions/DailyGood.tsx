import { useApp } from '../../lib/store';
import { MissionCard } from './MissionCard';
import { Empty, PageHeader } from '../../components/ui';

export function DailyGood() {
  const { missions, completed } = useApp();
  const open = missions.filter((m) => !completed.has(m.id));
  const done = missions.filter((m) => completed.has(m.id));
  return (
    <div>
      <PageHeader kicker="Daily Good" title="Small actions. Big ripples.">
        Voluntary, free and solo-friendly. Skip anything that doesn’t fit your day.
      </PageHeader>
      <div className="space-y-4">
        {open.length ? open.map((m) => <MissionCard key={m.id} mission={m} done={false} />) : <Empty icon="check" title="You did them all!">New missions appear as new stories arrive.</Empty>}
        {done.length > 0 && <h2 className="pt-4 font-display text-lg font-bold text-forest">Completed</h2>}
        {done.map((m) => (
          <MissionCard key={m.id} mission={m} done />
        ))}
      </div>
    </div>
  );
}
