import { Link } from 'react-router-dom';

// Symmetric sound wave: gold outer bars, green inner bars, a dip in the middle.
const BARS: { h: number; c: 'gold' | 'green' }[] = [
  { h: 0.24, c: 'gold' },
  { h: 0.44, c: 'gold' },
  { h: 0.68, c: 'gold' },
  { h: 1, c: 'green' },
  { h: 0.66, c: 'green' },
  { h: 0.38, c: 'green' },
  { h: 0.66, c: 'green' },
  { h: 1, c: 'green' },
  { h: 0.68, c: 'gold' },
  { h: 0.44, c: 'gold' },
  { h: 0.24, c: 'gold' },
];
const COLORS = { gold: '#DDA63D', green: '#4F7F68' };

export function WaveMark({ className = 'h-8 w-auto', animate = false }: { className?: string; animate?: boolean }) {
  const w = 10;
  const gap = 9;
  const H = 100;
  return (
    <svg viewBox={`0 0 ${BARS.length * w + (BARS.length - 1) * gap} ${H}`} className={className} aria-hidden="true">
      {BARS.map((b, i) => {
        const h = b.h * H;
        return (
          <rect
            key={i}
            x={i * (w + gap)}
            y={(H - h) / 2}
            width={w}
            height={h}
            rx={w / 2}
            fill={COLORS[b.c]}
            className={animate ? 'wave-bar' : undefined}
            style={animate ? { transformOrigin: 'center', transformBox: 'fill-box', animationDelay: `${Math.abs(i - 5) * 110}ms` } : undefined}
          />
        );
      })}
    </svg>
  );
}

export function Wordmark({ size = 'md', tone = 'dark', sub = true, subHidden = false }: { size?: 'sm' | 'md' | 'lg'; tone?: 'dark' | 'light'; sub?: boolean; subHidden?: boolean }) {
  const text = size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-lg' : 'text-xl';
  const subText = size === 'lg' ? 'text-sm' : 'text-[11px]';
  return (
    <span className="leading-none">
      <span className={`block font-display font-bold tracking-[0.18em] ${text} ${tone === 'dark' ? 'text-forest' : 'text-cream'}`}>munison</span>
      {sub && <span className={`block overflow-hidden font-medium tracking-[0.04em] transition-all duration-300 ${subHidden ? 'mt-0 max-h-0 opacity-0' : 'mt-1 max-h-4 opacity-100'} ${subText} ${tone === 'dark' ? 'text-muted' : 'text-cream/70'}`}>Munich in Unison</span>}
    </span>
  );
}

export function Logo({ compact = false, tight = false }: { compact?: boolean; tight?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="munison home">
      <WaveMark className={`w-auto transition-all duration-300 ${tight ? 'h-6' : 'h-8'}`} />
      {!compact && <Wordmark size="sm" subHidden={tight} />}
    </Link>
  );
}
