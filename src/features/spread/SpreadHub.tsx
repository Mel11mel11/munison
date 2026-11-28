import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { Icon, WithIcon, type IconName } from '../../components/NavIcons';

const PATHS = [
  { to: '/spread/spark', icon: 'spread' as IconName, name: 'Leave a Spark', desc: 'Put a kind act or beautiful moment on the CityPulse map. Public, approximate place.', color: 'bg-gold/20' },
  { to: '/spread/stranger', icon: 'mail' as IconName, name: 'Dear Stranger', desc: 'Send an anonymous kind message to a random person. Private, moderated.', color: 'bg-rose/15' },
  { to: '/spread/pass', icon: 'qr' as IconName, name: 'Pass It On', desc: 'Make a gift with a QR code or link. They open it in the browser, no install needed.', color: 'bg-sky/15' },
];

export function SpreadHub() {
  return (
    <div>
      <PageHeader kicker="Spread" title="Make someone’s day.">
        Three ways to pass happiness on. Pick whichever fits the moment; none is required.
      </PageHeader>
      <div className="grid gap-4">
        {PATHS.map((p) => (
          <Link key={p.to} to={p.to} className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${p.color}`} aria-hidden>
              <Icon name={p.icon} className="h-7 w-7 text-forest" />
            </span>
            <span className="flex-1">
              <span className="block font-display text-xl font-bold text-forest">{p.name}</span>
              <span className="text-sm text-muted">{p.desc}</span>
            </span>
            <Icon name="arrow" className="h-5 w-5 text-muted" />
          </Link>
        ))}
        <Link to="/scan" className="btn-ghost justify-self-start"><WithIcon icon="camera">Scan a Pass It On code</WithIcon></Link>
      </div>
      <p className="mt-8 text-center font-display text-lg text-forest italic">Every kindness starts with a spark. Every spark can create a ripple.</p>
    </div>
  );
}
