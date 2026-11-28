import type { ReactNode } from 'react';

export type NavIconName = 'discover' | 'pulse' | 'spread' | 'listen' | 'ripple' | 'mail' | 'info';

// One thin-line family (24px grid, 1.6 stroke, round caps) so the set reads as one design.
const PATHS: Record<NavIconName, ReactNode> = {
  discover: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.46 5.46l1.41 1.41M17.13 17.13l1.41 1.41M5.46 18.54l1.41-1.41M17.13 6.87l1.41-1.41" />
    </>
  ),
  pulse: (
    <>
      <path d="M12 21s-6.25-5.4-6.25-10.5a6.25 6.25 0 0 1 12.5 0C18.25 15.6 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.25" />
    </>
  ),
  spread: (
    <>
      <path d="M12 3.5c.6 3.9 2.1 5.4 6 6-3.9.6-5.4 2.1-6 6-.6-3.9-2.1-5.4-6-6 3.9-.6 5.4-2.1 6-6Z" />
      <path d="M18.5 15.5c.25 1.5.85 2.1 2.25 2.35-1.4.25-2 .85-2.25 2.35-.25-1.5-.85-2.1-2.25-2.35 1.4-.25 2-.85 2.25-2.35Z" />
    </>
  ),
  listen: <path d="M3.5 11v2M7 8.5v7M10.5 5v14M14 7.5v9M17.5 9.5v5M21 11v2" />,
  ripple: (
    <>
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="8.75" strokeDasharray="2.5 2.5" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m3.75 7 8.25 6 8.25-6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M12 11v5M12 8v.01" />
    </>
  ),
};

export function NavIcon({ name, className = 'h-5 w-5' }: { name: NavIconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
