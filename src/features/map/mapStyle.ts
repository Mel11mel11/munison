import type { StyleSpecification, LayerSpecification, ExpressionSpecification } from 'maplibre-gl';

// OpenFreeMap vector tiles (free, no key, OpenStreetMap data), restyled as a hand-painted
// watercolour illustration: teal city blocks, paper-white streets, green parks with drawn trees.
export const BASE_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

const INK = '#1f2b2b';
const PAPER = '#f6f2e7';

type AnyLayer = LayerSpecification & { paint?: Record<string, unknown>; layout?: Record<string, unknown>; minzoom?: number };

const width = (stops: [number, number][]): ExpressionSpecification => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops.flat()] as ExpressionSpecification;
const MAJOR = width([[9, 1.2], [12, 3], [14, 7], [16, 18], [18, 40]]);
const MEDIUM = width([[10, 0.6], [12, 1.8], [14, 5], [16, 13], [18, 30]]);
const MINOR = width([[12, 0.8], [14, 3.6], [15, 6], [16, 10], [18, 24]]);
const PATH = width([[14, 0.6], [16, 1.6], [18, 3.5]]);

function restyle(layer: AnyLayer): AnyLayer | null {
  const id = layer.id;
  const paint: Record<string, unknown> = {};
  const layout: Record<string, unknown> = { ...(layer.layout ?? {}) };
  if ('visibility' in layout) delete layout.visibility;

  // An illustration keeps only what tells the story: blocks, streets, water, green and names.
  if (/^poi_|shield|one_way|natural_earth|road_area_pattern|hatching|aeroway|boundary|casing|building|park_outline|landuse_|landcover_(ice|sand|wetland)|highway-name-path|path_pedestrian|label_country|label_state/.test(id)) return null;

  switch (layer.type) {
    case 'background':
      paint['background-pattern'] = 'wc-land';
      break;
    case 'fill':
      if (id === 'water') paint['fill-pattern'] = 'wc-water';
      else if (/park|landcover_(wood|grass)/.test(id)) paint['fill-pattern'] = 'wc-park';
      else if (id === 'building') {
        paint['fill-color'] = '#0d5466';
        paint['fill-opacity'] = ['interpolate', ['linear'], ['zoom'], 14, 0, 16, 0.18];
      } else return null;
      break;
    case 'line':
      if (/waterway/.test(id)) {
        paint['line-color'] = '#2a7f9e';
        paint['line-width'] = width([[10, 1], [14, 3], [17, 8]]);
      } else if (/rail/.test(id)) {
        paint['line-color'] = INK;
        paint['line-opacity'] = 0.55;
        paint['line-width'] = width([[12, 0.6], [16, 1.6]]);
      } else if (/path_pedestrian/.test(id)) {
        paint['line-color'] = PAPER;
        paint['line-opacity'] = 0.85;
        paint['line-width'] = PATH;
        paint['line-dasharray'] = [2, 1.5];
      } else if (/motorway|trunk_primary/.test(id)) {
        paint['line-color'] = PAPER;
        paint['line-width'] = MAJOR;
      } else if (/secondary_tertiary/.test(id)) {
        paint['line-color'] = PAPER;
        paint['line-width'] = MEDIUM;
      } else if (/minor|street|link|service_track/.test(id)) {
        paint['line-color'] = PAPER;
        paint['line-opacity'] = /service_track/.test(id) ? 0.7 : 0.95;
        paint['line-width'] = MINOR;
      } else return null;
      layout['line-cap'] = 'round';
      layout['line-join'] = 'round';
      break;
    case 'symbol': {
      const isRoad = /highway-name/.test(id);
      const isWater = /water/.test(id);
      layout['text-transform'] = 'uppercase';
      layout['text-letter-spacing'] = isRoad ? 0.18 : 0.22;
      layout['text-font'] = isWater ? ['Noto Sans Italic'] : ['Noto Sans Bold'];
      if (isRoad) layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 13, 9, 16, 12, 18, 15];
      paint['text-color'] = isWater ? '#e9f6fa' : INK;
      // Hand-lettered look: road names sit in the white street without a halo; place names keep a soft paper halo.
      paint['text-halo-color'] = 'rgba(246,242,231,0.85)';
      paint['text-halo-width'] = isRoad ? 0 : 1.4;
      break;
    }
    default:
      return null;
  }
  return { ...layer, paint, layout } as AnyLayer;
}

let pending: Promise<StyleSpecification> | null = null;

// Shared promise: the app starts this at boot, so the map page finds the style already there.
export function loadMunisonStyle(): Promise<StyleSpecification> {
  pending ??= fetch(BASE_STYLE_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`Map style failed (${res.status})`);
      return res.json() as Promise<StyleSpecification>;
    })
    .then((base) => ({ ...base, layers: (base.layers as AnyLayer[]).map(restyle).filter((l): l is AnyLayer => !!l) }))
    .catch((e) => {
      pending = null;
      throw e;
    });
  return pending;
}
