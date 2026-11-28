import { DISTRICT_PROFILE } from '../../data/soundscapes';

export type LatLng = [number, number];

export interface District {
  code: string;
  name: string;
  center: LatLng; // mean of boundary vertices from the official GeoJSON
}

export const DISTRICTS: District[] = [
  { code: '01', name: 'Altstadt-Lehel', center: [48.1409, 11.5868] },
  { code: '02', name: 'Ludwigsvorstadt-Isarvorstadt', center: [48.129, 11.5646] },
  { code: '03', name: 'Maxvorstadt', center: [48.1483, 11.5727] },
  { code: '04', name: 'Schwabing-West', center: [48.168, 11.5697] },
  { code: '05', name: 'Au-Haidhausen', center: [48.1325, 11.5924] },
  { code: '06', name: 'Sendling', center: [48.1159, 11.5477] },
  { code: '07', name: 'Sendling-Westpark', center: [48.1149, 11.5249] },
  { code: '08', name: 'Schwanthalerhöhe', center: [48.136, 11.5378] },
  { code: '09', name: 'Neuhausen-Nymphenburg', center: [48.1591, 11.5121] },
  { code: '10', name: 'Moosach', center: [48.1832, 11.5044] },
  { code: '11', name: 'Milbertshofen-Am Hart', center: [48.1935, 11.5672] },
  { code: '12', name: 'Schwabing-Freimann', center: [48.1962, 11.6098] },
  { code: '13', name: 'Bogenhausen', center: [48.1593, 11.6446] },
  { code: '14', name: 'Berg am Laim', center: [48.13, 11.6304] },
  { code: '15', name: 'Trudering-Riem', center: [48.1214, 11.6892] },
  { code: '16', name: 'Ramersdorf-Perlach', center: [48.0953, 11.6483] },
  { code: '17', name: 'Obergiesing-Fasangarten', center: [48.1033, 11.5952] },
  { code: '18', name: 'Untergiesing-Harlaching', center: [48.0974, 11.559] },
  { code: '19', name: 'Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln', center: [48.0892, 11.5163] },
  { code: '20', name: 'Hadern', center: [48.1143, 11.4763] },
  { code: '21', name: 'Pasing-Obermenzing', center: [48.1528, 11.4606] },
  { code: '22', name: 'Aubing-Lochhausen-Langwied-Freiham', center: [48.1642, 11.4109] },
  { code: '23', name: 'Allach-Untermenzing', center: [48.1947, 11.4637] },
  { code: '24', name: 'Feldmoching-Hasenbergl', center: [48.2184, 11.5191] },
  { code: '25', name: 'Laim', center: [48.1393, 11.5151] },
];

export const DISTRICT_BY_CODE: Record<string, District> = Object.fromEntries(DISTRICTS.map((d) => [d.code, d]));

type LandmarkShape = { kind: 'circle'; center: LatLng; radiusM: number } | { kind: 'polygon'; ring: LatLng[] } | { kind: 'line'; points: LatLng[]; bufferM: number };

export interface Landmark {
  id: string;
  name: string;
  profileId: string;
  center: LatLng;
  shape: LandmarkShape;
}

// Hand-drawn approximate outlines for recognisable places; good enough to pick a soundscape, not for navigation.
export const LANDMARKS: Landmark[] = [
  { id: 'marienplatz', name: 'Marienplatz', profileId: 'altstadt', center: [48.1372, 11.5755], shape: { kind: 'circle', center: [48.1372, 11.5755], radiusM: 350 } },
  { id: 'olympiapark', name: 'Olympiapark', profileId: 'olympiapark', center: [48.1747, 11.551], shape: { kind: 'circle', center: [48.1747, 11.551], radiusM: 900 } },
  {
    id: 'englischer-garten',
    name: 'Englischer Garten',
    profileId: 'englischer-garten',
    center: [48.1642, 11.6056],
    shape: {
      kind: 'polygon',
      ring: [
        [48.1435, 11.5875], [48.15, 11.59], [48.158, 11.593], [48.165, 11.6], [48.176, 11.608], [48.188, 11.618],
        [48.187, 11.626], [48.172, 11.616], [48.158, 11.604], [48.147, 11.596],
      ],
    },
  },
  {
    id: 'isar',
    name: 'Isar',
    profileId: 'isar',
    center: [48.1291, 11.5776],
    shape: {
      kind: 'line',
      bufferM: 180,
      points: [
        [48.099, 11.544], [48.111, 11.556], [48.123, 11.568], [48.129, 11.5775], [48.132, 11.585], [48.138, 11.59],
        [48.143, 11.596], [48.153, 11.602], [48.168, 11.613], [48.185, 11.621],
      ],
    },
  },
  { id: 'glockenbach', name: 'Glockenbachviertel', profileId: 'glockenbach', center: [48.131, 11.572], shape: { kind: 'circle', center: [48.131, 11.572], radiusM: 450 } },
];

export const LANDMARK_BY_ID: Record<string, Landmark> = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));

const R = 6371000;
export function distanceM(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function distanceToSegmentM(p: LatLng, a: LatLng, b: LatLng): number {
  // Local equirectangular projection is accurate enough at city scale.
  const k = Math.cos((p[0] * Math.PI) / 180);
  const ax = a[1] * k, ay = a[0], bx = b[1] * k, by = b[0], px = p[1] * k, py = p[0];
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return distanceM(p, [ay + t * dy, (ax + t * dx) / k]);
}

export function pointInRing(p: LatLng, ring: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i];
    const [yj, xj] = ring[j];
    if (yi > p[0] !== yj > p[0] && p[1] < ((xj - xi) * (p[0] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function landmarkAt(p: LatLng): Landmark | null {
  for (const l of LANDMARKS) {
    const s = l.shape;
    if (s.kind === 'circle' && distanceM(p, s.center) <= s.radiusM) return l;
    if (s.kind === 'polygon' && pointInRing(p, s.ring)) return l;
    if (s.kind === 'line') {
      for (let i = 0; i < s.points.length - 1; i++) if (distanceToSegmentM(p, s.points[i], s.points[i + 1]) <= s.bufferM) return l;
    }
  }
  return null;
}

// GeoJSON stores [lng, lat]; districts are loaded once from the bundled official file.
type GeoFeature = { properties: { code: string; name: string }; geometry: { type: 'MultiPolygon'; coordinates: number[][][][] } };
let districtGeo: GeoFeature[] | null = null;

export function setDistrictGeometry(features: GeoFeature[]): void {
  districtGeo = features;
}

export function districtAt(p: LatLng): District | null {
  if (!districtGeo) return null;
  for (const f of districtGeo) {
    for (const poly of f.geometry.coordinates) {
      const ring = poly[0].map(([lng, lat]) => [lat, lng] as LatLng);
      if (pointInRing(p, ring)) return DISTRICT_BY_CODE[f.properties.code] ?? null;
    }
  }
  return null;
}

export interface ProfileResolution {
  profileId: string;
  source: 'landmark' | 'district' | 'default';
  landmarkId: string | null;
  districtCode: string | null;
}

// Landmark first, district second, default last.
export function resolveProfile(opts: { point?: LatLng | null; districtCode?: string | null; landmarkId?: string | null }): ProfileResolution {
  const landmark = opts.landmarkId ? LANDMARK_BY_ID[opts.landmarkId] : opts.point ? landmarkAt(opts.point) : null;
  const districtCode = opts.districtCode ?? (opts.point ? districtAt(opts.point)?.code ?? null : null);
  if (landmark) return { profileId: landmark.profileId, source: 'landmark', landmarkId: landmark.id, districtCode };
  if (districtCode && DISTRICT_PROFILE[districtCode]) return { profileId: DISTRICT_PROFILE[districtCode], source: 'district', landmarkId: null, districtCode };
  return { profileId: 'default', source: 'default', landmarkId: null, districtCode };
}

export function placeLabel(opts: { landmarkId?: string | null; districtCode?: string | null }): string {
  if (opts.landmarkId && LANDMARK_BY_ID[opts.landmarkId]) return LANDMARK_BY_ID[opts.landmarkId].name;
  if (opts.districtCode && DISTRICT_BY_CODE[opts.districtCode]) return DISTRICT_BY_CODE[opts.districtCode].name;
  return 'Munich';
}

// Public points are rounded to ~100 m so a Spark never pins an exact doorstep.
export function coarsen(p: LatLng): LatLng {
  return [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];
}

export const MUNICH_CENTER: LatLng = [48.1374, 11.5755];
export const MUNICH_BOUNDS: [LatLng, LatLng] = [[48.06, 11.36], [48.25, 11.72]];
