import type { ReactNode } from 'react';

// One thin-line family (24px grid, 1.6 stroke, round caps) used for navigation and in-text icons.
const PATHS = {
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
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  flower: (
    <>
      <circle cx="12" cy="12" r="2.25" />
      <path d="M12 9.75C10 8 10 4 12 4s2 4 0 5.75ZM14.25 12C16 10 20 10 20 12s-4 2-5.75 0ZM12 14.25C14 16 14 20 12 20s-2-4 0-5.75ZM9.75 12C8 14 4 14 4 12s4-2 5.75 0Z" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8.5" r="2.75" />
      <circle cx="16.5" cy="9.5" r="2.25" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M15 14.2c2.6-.4 4.9 1.2 5.5 4.3" />
    </>
  ),
  leaf: <path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19l7-7" />,
  pen: <path d="m4 20 1-4L15.5 5.5a2.1 2.1 0 0 1 3 3L8 19l-4 1ZM13.5 7.5l3 3" />,
  cup: <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9ZM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5" />,
  helping: <path d="M3 15h3l4 3h5a2 2 0 0 0 0-4h-3M6 15v5H3M14 4.6a2 2 0 0 1 3.5 1.3c0 2.2-3.5 4.1-3.5 4.1s-3.5-1.9-3.5-4.1A2 2 0 0 1 14 4.6Z" />,
  smile: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M8.5 14c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8M9 9.5v.01M15 9.5v.01" />
    </>
  ),
  sunrise: <path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 6v3M5.6 10.6 7 12M18.4 10.6 17 12M2.75 14.5h1.5M19.75 14.5h1.5" />,
  check: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="m8 12.5 2.7 2.5L16 9.5" />
    </>
  ),
  play: <path d="M8 5.5v13l10-6.5-10-6.5Z" />,
  stop: <rect x="7" y="7" width="10" height="10" rx="1.5" />,
  volume: <path d="M4 9.5h3l4.5-4v13L7 14.5H4v-5ZM15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" />,
  mute: <path d="M4 9.5h3l4.5-4v13L7 14.5H4v-5ZM16 9.5l5 5M21 9.5l-5 5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  access: (
    <>
      <circle cx="12" cy="4.75" r="1.5" />
      <path d="m5 8.5 7 1.5 7-1.5M12 10v4.5M12 14.5l-3 6M12 14.5l3 6" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M3.25 12h17.5M12 3.25c2.5 2.6 3.5 5.6 3.5 8.75s-1 6.15-3.5 8.75c-2.5-2.6-3.5-5.6-3.5-8.75S9.5 5.85 12 3.25Z" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="9" width="16" height="4" rx="1" />
      <path d="M5.5 13v7h13v-7M12 9v11M12 9c-1.5-3.5-5-4-5-1.5S10 9 12 9Zm0 0c1.5-3.5 5-4 5-1.5S14 9 12 9Z" />
    </>
  ),
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2v2h-2zM18 14h2M14 19h2M18 18h2v2h-2z" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8.5 8.5v.01M15.5 15.5v.01M12 12v.01M15.5 8.5v.01M8.5 15.5v.01" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  trash: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />,
  link: <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />,
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="17" cy="6" r="2.5" />
      <circle cx="17" cy="18" r="2.5" />
      <path d="m8.2 10.8 6.6-3.6M8.2 13.2l6.6 3.6" />
    </>
  ),
  map: <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2v-13ZM9 4.5v13M15 6.5v13" />,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6v.01M4 12v.01M4 18v.01" />,
  locate: (
    <>
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 2.75v3M12 18.25v3M2.75 12h3M18.25 12h3" />
    </>
  ),
  pencil: <path d="M14.5 5.5l4 4M4 20l1.2-4.8L15.5 4.9a1.9 1.9 0 0 1 2.7 0l.9.9a1.9 1.9 0 0 1 0 2.7L8.8 18.8 4 20Z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  warn: <path d="M12 4 2.75 19.5h18.5L12 4ZM12 10v4.5M12 17v.01" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;
export type NavIconName = IconName;

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export const NavIcon = Icon;

// Text followed by a small icon, the house style for labels.
export function WithIcon({ children, icon, className = '' }: { children: ReactNode; icon: IconName; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {children}
      <Icon name={icon} className="h-[1.05em] w-[1.05em] shrink-0" />
    </span>
  );
}
