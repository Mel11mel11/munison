import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from './NavIcons';

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 p-10 text-muted">
      <span className="relative flex h-4 w-4">
        <span className="ripple-ring absolute inline-flex h-full w-full rounded-full bg-gold" />
        <span className="relative inline-flex h-4 w-4 rounded-full bg-gold" />
      </span>
      {label}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-forest/5 ${className}`} />;
}

export function DemoBadge({ children = 'Demo example' }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-lavender/70 bg-lavender/10 px-2 py-0.5 text-[11px] font-semibold text-lavender" title="Seeded sample content, not a real citizen contribution">
      {children}
      <span className="inline-block h-2.5 w-2.5 rounded-full border border-dashed border-current" aria-hidden />
    </span>
  );
}

export function AiBadge({ children = 'AI summary' }: { children?: ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-sky/10 px-2 py-0.5 text-[11px] font-semibold text-sky">{children}<Icon name="spread" className="h-3 w-3" /></span>;
}

export function CommunityBadge() {
  return <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-semibold text-gold-2">Community-reported</span>;
}

export function PageHeader({ title, kicker, children, back }: { title: string; kicker?: string; children?: ReactNode; back?: string }) {
  return (
    <header className="mb-5">
      {back && (
        <Link to={back} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-forest">
          ← Back
        </Link>
      )}
      {kicker && <p className="text-xs font-semibold tracking-[0.18em] text-gold-2 uppercase">{kicker}</p>}
      <h1 className="font-display text-3xl leading-tight font-bold text-forest md:text-4xl">{title}</h1>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </header>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-2xl bg-rose/10 p-4 text-sm text-ink ring-1 ring-rose/30">
      <Icon name="warn" className="mt-0.5 h-4 w-4 shrink-0 text-rose" />
      <div className="flex-1">{message}</div>
      {onRetry && (
        <button className="font-semibold text-forest underline" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 p-8 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gold/15 text-forest">
        <Icon name={icon} className="h-7 w-7" />
      </div>
      <p className="font-display text-lg font-bold text-forest">{title}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1200] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-forest-2/40" aria-label="Close" onClick={onClose} />
      <div className="sheet-in relative max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-cream p-5 pb-[calc(1.25rem+var(--safe-bottom))] shadow-2xl md:max-w-lg md:rounded-3xl">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-forest/15 md:hidden" />
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-forest">{title}</h2>
          <button className="rounded-full p-2 text-muted hover:bg-forest/5" onClick={onClose} aria-label="Close">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function timeAgo(iso: string): string {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return 'Date not stated';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
