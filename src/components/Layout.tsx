import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../lib/store';
import { usePlayer } from './MotifPlayer';
import { getVolume, setMuted, setVolume, stop } from '../features/music/engine';
import { ErrorBox, Spinner } from './ui';
import { Logo } from './Brand';
import { Welcome } from './Welcome';
import { Icon, NavIcon, type NavIconName } from './NavIcons';

const NAV = [
  { to: '/', label: 'Discover', icon: 'discover' as NavIconName, hint: 'Good news & today’s mission', end: true },
  { to: '/map', label: 'CityPulse', icon: 'pulse' as NavIconName, hint: 'Map of kind acts' },
  { to: '/spread', label: 'Spread', icon: 'spread' as NavIconName, hint: 'Share a kind act or word' },
  { to: '/listen', label: 'Listen', icon: 'listen' as NavIconName, hint: 'Hear the city’s music' },
  { to: '/me', label: 'My Ripple', icon: 'ripple' as NavIconName, hint: 'Your sparks & replies' },
];
const SIDEBAR_KEY = 'munison-sidebar-collapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
}

function MailButton() {
  const { unread } = useApp();
  return (
    <Link to="/mail" className="relative grid h-10 w-10 place-items-center rounded-full bg-white text-lg shadow-sm ring-1 ring-forest/10 text-forest" aria-label={`Happy Mail${unread ? `, ${unread} unread` : ''}`}>
      <NavIcon name="mail" className="h-5 w-5" />
      {unread > 0 && <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose px-1 text-[11px] font-bold text-white">{unread}</span>}
    </Link>
  );
}

function NowPlaying() {
  const s = usePlayer();
  const [{ volume, muted }, setV] = useState(getVolume());
  if (s.status === 'blocked')
    return (
      <div className="fixed inset-x-3 bottom-[calc(5.5rem+var(--safe-bottom))] z-[1100] md:bottom-4 md:left-auto md:w-96">
        <ErrorBox message={`Sound could not start: ${s.message} Tap play again, and check that your phone is not on silent.`} />
      </div>
    );
  if (s.status !== 'playing' && s.status !== 'loading') return null;
  return (
    <div className="fixed inset-x-3 bottom-[calc(5.5rem+var(--safe-bottom))] z-[1100] flex items-center gap-3 rounded-full bg-forest px-4 py-2 text-cream shadow-xl md:bottom-4 md:left-auto md:w-96">
      <span className="flex h-5 items-end gap-0.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="pulse-bar w-1 rounded bg-gold" style={{ height: '100%', animationDelay: `${i * 120}ms` }} />
        ))}
      </span>
      <span className="flex-1 truncate text-sm font-medium">{s.status === 'loading' ? 'Tuning instruments…' : 'Now playing'}</span>
      <button className="rounded-full px-2 text-lg" onClick={() => { setMuted(!muted); setV(getVolume()); }} aria-label={muted ? 'Unmute' : 'Mute'}>
        <Icon name={muted ? 'mute' : 'volume'} className="h-5 w-5" />
      </button>
      <input aria-label="Volume" type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => { setVolume(Number(e.target.value)); setV(getVolume()); }} className="w-20 accent-gold" />
      <button className="rounded-full bg-cream/15 px-3 py-1 text-sm font-semibold" onClick={stop}>
        Stop
      </button>
    </div>
  );
}

// Phone header: hides while you scroll down to read, comes back as soon as you scroll up,
// and turns compact and solid once the page has moved.
function useScrollHeader(path: string) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = Math.max(0, window.scrollY);
        const dy = y - last.current;
        setScrolled(y > 8);
        if (y < 96) setHidden(false);
        else if (dy > 6) setHidden(true);
        else if (dy < -4) setHidden(false);
        if (Math.abs(dy) > 4 || y < 96) last.current = y;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  // A new page starts at the top with the header visible.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    last.current = 0;
    setHidden(false);
    setScrolled(false);
  }, [path]);
  return { hidden, scrolled };
}

export function Layout() {
  const { ready, initError, online, toasts, mode, unread } = useApp();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0');
    } catch {
      /* preference lasts for this visit only */
    }
    // Leaflet resizes on window resize; fire one after the width transition.
    setTimeout(() => window.dispatchEvent(new Event('resize')), 220);
  }
  const fullBleed = loc.pathname === '/map';
  const { hidden, scrolled } = useScrollHeader(loc.pathname);
  return (
    <div className="flex min-h-full">
      <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col gap-5 border-r border-forest/10 bg-cream-2/60 py-5 transition-[width] duration-200 md:flex ${collapsed ? 'w-[76px] px-3' : 'w-64 px-4'}`}>
        <div className={`flex items-center ${collapsed ? 'flex-col gap-3' : 'justify-between gap-2'}`}>
          <Logo compact={collapsed} />
          <button
            type="button"
            onClick={toggle}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-forest hover:bg-forest/10"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg viewBox="0 0 24 24" className={`h-5 w-5 transition-transform ${collapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <path d="M9 4v16M15 10l-2 2 2 2" />
            </svg>
          </button>
        </div>
        <nav className="flex flex-col gap-1" aria-label="Main">
          {[...NAV, { to: '/mail', label: 'Happy Mail', icon: 'mail' as NavIconName, hint: unread ? `${unread} new for you` : 'Kind words for you', end: false }].map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              title={collapsed ? `${n.label}: ${n.hint}` : undefined}
              aria-label={collapsed ? n.label : undefined}
              className={({ isActive }) => `relative flex items-center gap-3 rounded-2xl py-2.5 transition ${collapsed ? 'justify-center px-0' : 'px-3'} ${isActive ? 'bg-forest text-cream' : 'text-forest hover:bg-forest/5'}`}
            >
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl transition ${isActive ? 'bg-cream/10 text-gold' : 'bg-forest/[0.06] text-forest'}`}>
                    <NavIcon name={n.icon} className="h-[18px] w-[18px]" />
                  </span>
                  {!collapsed && (
                    <span className="min-w-0 leading-tight">
                      <span className="block text-sm font-semibold">{n.label}</span>
                      <span className={`block truncate text-[11px] ${isActive ? 'text-cream/75' : 'text-muted'}`}>{n.hint}</span>
                    </span>
                  )}
                  {n.to === '/mail' && unread > 0 && <span className={`absolute grid h-5 min-w-5 place-items-center rounded-full bg-rose px-1 text-[11px] font-bold text-white ${collapsed ? 'top-0.5 right-1' : 'top-1/2 right-3 -translate-y-1/2'}`}>{unread}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        {!collapsed ? (
          <div className="mt-auto space-y-2 text-xs text-muted">
            <p className="font-display text-sm text-forest italic">Happiness is contagious.</p>
            <Link to="/about" className="underline">About, privacy & sources</Link>
            {mode === 'local' && <p className="rounded-xl bg-lavender/10 p-2 text-lavender">Local demo mode: data stays in this browser.</p>}
          </div>
        ) : (
          <Link to="/about" className="mt-auto grid h-9 place-items-center rounded-xl text-muted hover:bg-forest/5" title="About, privacy & sources" aria-label="About, privacy & sources"><NavIcon name="info" className="h-[18px] w-[18px]" /></Link>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`fixed inset-x-0 top-0 z-[1000] flex items-center justify-between gap-3 px-4 transition-[transform,padding,background-color,box-shadow] duration-300 ease-out md:hidden ${scrolled ? 'bg-cream py-2 shadow-[0_6px_18px_-12px_rgba(29,56,46,0.45)]' : 'border-b border-forest/5 bg-cream py-3'} ${hidden && !fullBleed ? '-translate-y-full' : 'translate-y-0'}`}
        >
          <Logo tight={scrolled} />
          <MailButton />
        </header>
        {/* Holds the header's full height so compacting it never shifts the page. */}
        <div className="h-[69px] shrink-0 md:hidden" aria-hidden />
        {!online && <div className="bg-gold/20 px-4 py-2 text-center text-sm text-forest">You are offline. Saved pages still work; new Sparks will need a connection.</div>}
        <main className={fullBleed ? 'flex-1' : 'mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28 md:px-8 md:pb-12'}>
          {!ready ? <Spinner label="Warming up Munich…" /> : initError ? <ErrorBox message={`MUNISON could not connect: ${initError}`} onRetry={() => location.reload()} /> : <Outlet />}
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-[1000] border-t border-forest/10 bg-cream/95 pb-[var(--safe-bottom)] backdrop-blur md:hidden" aria-label="Main">
        <ul className="grid grid-cols-5">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink to={n.to} end={n.end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-forest' : 'text-muted'}`}>
                {({ isActive }) => (
                  <>
                    <span className={`grid h-8 w-12 place-items-center rounded-full transition ${isActive ? 'bg-forest text-gold' : 'text-forest/70'}`} aria-hidden>
                      <NavIcon name={n.icon} className="h-5 w-5" />
                    </span>
                    {n.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <Welcome />
      <NowPlaying />
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[1300] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto rounded-full px-4 py-2 text-sm font-medium shadow-lg ${t.kind === 'error' ? 'bg-rose text-white' : 'bg-forest text-cream'}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
