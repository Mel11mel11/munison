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

// Landkreise around Munich (boundaries from OpenStreetMap). Codes use the official
// Gemeindeschlüssel so they never clash with the two-digit city district codes.
export const LANDKREISE: District[] = [
  { code: 'LK09184', name: 'Landkreis München', center: [48.0662, 11.6102] },
  { code: 'LK09178', name: 'Landkreis Freising', center: [48.4652, 11.7609] },
  { code: 'LK09174', name: 'Landkreis Dachau', center: [48.3499, 11.3284] },
  { code: 'LK09175', name: 'Landkreis Ebersberg', center: [48.0676, 11.9269] },
  { code: 'LK09177', name: 'Landkreis Erding', center: [48.2819, 12.0393] },
  { code: 'LK09179', name: 'Landkreis Fürstenfeldbruck', center: [48.1803, 11.1756] },
  { code: 'LK09188', name: 'Landkreis Starnberg', center: [47.9754, 11.2695] },
];

export const isLandkreis = (code: string | null | undefined) => !!code && code.startsWith('LK');

export const DISTRICT_BY_CODE: Record<string, District> = Object.fromEntries([...DISTRICTS, ...LANDKREISE].map((d) => [d.code, d]));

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

// Towns in the surrounding Landkreise (coordinates from OpenStreetMap / Nominatim). They play their Landkreis' soundscape.
const town = (id: string, name: string, center: LatLng, lk: string): Landmark & { landkreis: string } => ({
  id,
  name,
  profileId: `lk-${lk}`,
  center,
  landkreis: `LK${lk}`,
  shape: { kind: 'circle', center, radiusM: 1500 },
});
export const TOWNS = [
  town('garching', 'Garching', [48.2514, 11.651], '09184'),
  town('unterschleissheim', 'Unterschleißheim', [48.277, 11.5535], '09184'),
  town('oberschleissheim', 'Oberschleißheim', [48.2549, 11.5546], '09184'),
  town('ismaning', 'Ismaning', [48.2242, 11.6715], '09184'),
  town('unterfoehring', 'Unterföhring', [48.1921, 11.6402], '09184'),
  town('unterhaching', 'Unterhaching', [48.0662, 11.6102], '09184'),
  town('ottobrunn', 'Ottobrunn', [48.0648, 11.6648], '09184'),
  town('haar', 'Haar', [48.1096, 11.7265], '09184'),
  town('gruenwald', 'Grünwald', [48.0487, 11.5301], '09184'),
  town('pullach', 'Pullach', [48.0556, 11.5217], '09184'),
  town('freising', 'Freising', [48.4008, 11.744], '09178'),
  town('neufahrn', 'Neufahrn bei Freising', [48.3333, 11.6514], '09178'),
  town('moosburg', 'Moosburg an der Isar', [48.4667, 11.9333], '09178'),
  town('dachau', 'Dachau', [48.2595, 11.4347], '09174'),
  town('karlsfeld', 'Karlsfeld', [48.2266, 11.4676], '09174'),
  town('erding', 'Erding', [48.3064, 11.9077], '09177'),
  town('starnberg', 'Starnberg', [47.9987, 11.3411], '09188'),
  town('gauting', 'Gauting', [48.0668, 11.3803], '09188'),
  town('fuerstenfeldbruck', 'Fürstenfeldbruck', [48.1795, 11.2547], '09179'),
  town('germering', 'Germering', [48.1374, 11.3614], '09179'),
  town('puchheim', 'Puchheim', [48.1705, 11.3526], '09179'),
  town('olching', 'Olching', [48.2078, 11.3279], '09179'),
  town('ebersberg', 'Ebersberg', [48.0783, 11.9694], '09175'),
  town('vaterstetten', 'Vaterstetten', [48.1058, 11.771], '09175'),
  town('poing', 'Poing', [48.1667, 11.8037], '09175'),
  town('grafing', 'Grafing', [48.0454, 11.9661], '09175'),
];

const ALL_PLACES: Landmark[] = [...LANDMARKS, ...TOWNS];
export const LANDMARK_BY_ID: Record<string, Landmark> = Object.fromEntries(ALL_PLACES.map((l) => [l.id, l]));
export const TOWN_LANDKREIS: Record<string, string> = Object.fromEntries(TOWNS.map((t) => [t.id, t.landkreis]));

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
  for (const l of ALL_PLACES) {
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
let districtGeo: GeoFeature[] = [];
let landkreisGeo: GeoFeature[] = [];

export function setDistrictGeometry(features: GeoFeature[]): void {
  districtGeo = features;
}
export function setLandkreisGeometry(features: GeoFeature[]): void {
  landkreisGeo = features;
}

// City districts are checked first; the Landkreise only cover what lies outside the city.
export function districtAt(p: LatLng): District | null {
  for (const f of [...districtGeo, ...landkreisGeo]) {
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
  const districtCode = opts.districtCode ?? (opts.landmarkId ? TOWN_LANDKREIS[opts.landmarkId] : undefined) ?? (opts.point ? districtAt(opts.point)?.code ?? null : null);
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
// Munich plus the seven surrounding Landkreise.
export const REGION_BOUNDS: [LatLng, LatLng] = [[47.85, 11.0], [48.62, 12.15]];
