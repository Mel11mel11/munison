import type { ReactNode } from 'react';

// Ink-drawn Munich landmarks for the illustrated map. Original simplified drawings.
const INK = '#1f2b2b';
const CREAM = '#fbf6ea';
const COPPER = '#6fa892';
const GOLD = '#d9a441';

const ink = { stroke: INK, strokeWidth: 1.3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

export interface LandmarkArt {
  id: string;
  name: string;
  lat: number;
  lng: number;
  w: number;
  h: number;
  art: ReactNode;
}

const windows = (xs: number[], y: number, h = 5) => xs.map((x) => <rect key={`${x}-${y}`} x={x} y={y} width={2.4} height={h} rx={1.2} fill="none" {...ink} strokeWidth={0.9} />);

export const LANDMARK_ART: LandmarkArt[] = [
  {
    id: 'frauenkirche',
    name: 'Frauenkirche',
    lat: 48.1386,
    lng: 11.5736,
    w: 64,
    h: 92,
    art: (
      <>
        <path d="M8 90V44l24-12 24 12v46Z" fill={CREAM} {...ink} />
        {[14, 38].map((x) => (
          <g key={x}>
            <rect x={x} y={26} width={12} height={64} fill={CREAM} {...ink} />
            <path d={`M${x} 26c0-7 2.5-9 6-13 3.5 4 6 6 6 13Z`} fill={COPPER} {...ink} />
            <path d={`M${x + 6} 13V5`} {...ink} />
            <circle cx={x + 6} cy={4} r={1.2} fill={GOLD} {...ink} strokeWidth={0.8} />
            {windows([x + 2.2, x + 7.2], 34, 8)}
            {windows([x + 2.2, x + 7.2], 50, 8)}
          </g>
        ))}
        <path d="M27 90V76a5 5 0 0 1 10 0v14" fill="none" {...ink} />
        <path d="M8 60h48M8 70h48" {...ink} strokeWidth={0.6} />
      </>
    ),
  },
  {
    id: 'olympiaturm',
    name: 'Olympiaturm',
    lat: 48.1744,
    lng: 11.5536,
    w: 40,
    h: 104,
    art: (
      <>
        <path d="M20 2v20" {...ink} />
        <path d="M17 22h6l1 8h-8Z" fill={CREAM} {...ink} />
        <ellipse cx={20} cy={34} rx={14} ry={4.5} fill={CREAM} {...ink} />
        <path d="M6 34v5c0 2.5 28 2.5 28 0v-5" fill={CREAM} {...ink} />
        <path d="M8 36.5h24" {...ink} strokeWidth={0.6} />
        <path d="M17 41l-1.5 56h9L23 41" fill={CREAM} {...ink} />
        <path d="M10 102l5.5-5h9l5.5 5Z" fill={CREAM} {...ink} />
        <path d="M18 52h4M18 64h4M18 76h4" {...ink} strokeWidth={0.6} />
      </>
    ),
  },
  {
    id: 'chinesischer-turm',
    name: 'Chinesischer Turm',
    lat: 48.1527,
    lng: 11.5917,
    w: 56,
    h: 84,
    art: (
      <>
        {[
          [4, 76, 52, 10],
          [9, 60, 42, 9],
          [14, 45, 32, 8],
          [18, 31, 24, 7],
          [22, 18, 16, 6],
        ].map(([x, y, w, h], i) => (
          <g key={i}>
            <path d={`M${x + 4} ${y}h${w - 8}v${h + 6}h-${w - 8}Z`} fill={CREAM} {...ink} />
            <path d={`M${x - 2} ${y + 1}q${w / 2 + 2} -${h} ${w + 4} 0l-4 4h-${w - 4}Z`} fill={COPPER} {...ink} />
          </g>
        ))}
        <path d="M28 8v-6" {...ink} />
        <circle cx={28} cy={10} r={2} fill={GOLD} {...ink} strokeWidth={0.8} />
        <path d="M14 84V80M42 84V80M28 84V80" {...ink} />
      </>
    ),
  },
  {
    id: 'friedensengel',
    name: 'Friedensengel',
    lat: 48.1395,
    lng: 11.5948,
    w: 36,
    h: 100,
    art: (
      <>
        <path d="M18 4c-3 2-4 6-1 8-5 0-9-3-10-7 1 6 5 9 9 10l-1 6h6l-1-6c4-1 8-4 9-10-1 4-5 7-10 7 3-2 2-6-1-8Z" fill={GOLD} {...ink} strokeWidth={1} />
        <path d="M13 21h10v4H13Z" fill={CREAM} {...ink} />
        <path d="M14 25l1 58h6l1-58" fill={CREAM} {...ink} />
        <path d="M15 40h6M15 56h6M15 72h6" {...ink} strokeWidth={0.6} />
        <path d="M8 83h20v8H8ZM4 91h28v7H4Z" fill={CREAM} {...ink} />
      </>
    ),
  },
  {
    id: 'siegestor',
    name: 'Siegestor',
    lat: 48.1524,
    lng: 11.582,
    w: 70,
    h: 64,
    art: (
      <>
        <path d="M24 14l4-8h14l4 8M30 6l2-4M35 6V1M40 6l-2-4" fill={GOLD} {...ink} strokeWidth={1} />
        <path d="M4 22h62v-8H4Z" fill={CREAM} {...ink} />
        <path d="M6 22v40h58V22" fill={CREAM} {...ink} />
        <path d="M27 62V42a8 8 0 0 1 16 0v20" fill="#cfe6ee" {...ink} />
        <path d="M10 62V48a5 5 0 0 1 10 0v14M50 62V48a5 5 0 0 1 10 0v14" fill="#cfe6ee" {...ink} />
        <path d="M23 24v38M47 24v38M6 30h58" {...ink} strokeWidth={0.7} />
      </>
    ),
  },
  {
    id: 'allianz-arena',
    name: 'Allianz Arena',
    lat: 48.2188,
    lng: 11.6247,
    w: 84,
    h: 44,
    art: (
      <>
        <path d="M4 24c0-11 17-18 38-18s38 7 38 18v6c0 7-17 12-38 12S4 37 4 30Z" fill="#e8605b" {...ink} />
        <path d="M4 24c0 7 17 12 38 12s38-5 38-12" fill="none" {...ink} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${10 + i * 8} 33l4-9M${14 + i * 8} 33l-4-9`} stroke={CREAM} strokeWidth={0.9} />
        ))}
        <ellipse cx={42} cy={20} rx={24} ry={7} fill="#cfe6ee" {...ink} strokeWidth={1} />
      </>
    ),
  },
  {
    id: 'nymphenburg',
    name: 'Schloss Nymphenburg',
    lat: 48.1583,
    lng: 11.5033,
    w: 96,
    h: 48,
    art: (
      <>
        <path d="M36 14l12-10 12 10" fill={COPPER} {...ink} />
        <path d="M36 14h24v32H36Z" fill={CREAM} {...ink} />
        <path d="M6 22h30v24H6ZM60 22h30v24H60Z" fill={CREAM} {...ink} />
        <path d="M4 22l4-5h26l2 5M60 22l2-5h26l4 5" fill={COPPER} {...ink} />
        {windows([10, 16, 22, 28, 64, 70, 76, 82], 28)}
        {windows([10, 16, 22, 28, 64, 70, 76, 82], 37)}
        {windows([40, 46.8, 53.6], 20, 7)}
        <path d="M44 46v-8a4 4 0 0 1 8 0v8" fill="none" {...ink} />
      </>
    ),
  },
];
