import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Map as MLMap, Marker, setWorkerUrl, type GeoJSONSource, type MapMouseEvent } from 'maplibre-gl';
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { FeatureCollection } from 'geojson';
import 'maplibre-gl/dist/maplibre-gl.css';
import { renderToStaticMarkup } from 'react-dom/server';
import { useApp, errorMessage } from '../../lib/store';
import { backend, CATEGORIES, type PublicSpark } from '../../lib/db';
import { DISTRICT_BY_CODE, REGION_BOUNDS, MUNICH_CENTER, isLandkreis, resolveProfile, placeLabel } from '../../lib/geo/places';
import { getProfile } from '../../data/soundscapes';
import { kindMeta, SparkCard } from '../../components/SparkCard';
import { Sheet, ErrorBox, timeAgo } from '../../components/ui';
import { PlayButton } from '../../components/MotifPlayer';
import { Icon, WithIcon } from '../../components/NavIcons';
import { loadMunisonStyle } from './mapStyle';
import { TEXTURES } from './textures';
import { LANDMARK_ART } from './landmarkArt';

// The worker is a standalone file; point MapLibre at it so bundling doesn't break its relative URL.
setWorkerUrl(mapWorkerUrl);

type TimeFilter = 'all' | '24h' | '7d';

export const CATEGORY_COLOR: Record<string, string> = {
  kindness: '#DDA63D',
  gratitude: '#C47785',
  discovery: '#679CBA',
  community: '#9B80B6',
  environment: '#5E8C61',
  creativity: '#E08A3C',
  'self-care': '#4D9C9C',
};

const RECENT_MS = 24 * 3600_000;
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const sizeFor = (zoom: number) => (zoom < 11 ? 24 : zoom < 13 ? 32 : 38);
const landmarkScale = (zoom: number) => Math.max(0.45, Math.min(1.35, 0.45 + (zoom - 11) * 0.3));

// Round "bubble" marker in the category colour with the kind's line icon. Every Spark keeps its own
// bubble at every zoom level; bubbles only shrink when zoomed out instead of merging into numbers.
function bubbleElement(s: PublicSpark, size: number, onClick: () => void): HTMLElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'spark-marker-btn';
  el.setAttribute('aria-label', `${kindMeta(s.kind).label}: ${s.text}`);
  const color = CATEGORY_COLOR[s.category] ?? '#294D40';
  const recent = Date.now() - Date.parse(s.createdAt) < RECENT_MS;
  const cls = ['lolli', recent && 'recent', s.isDemo && 'demo', s.isMine && 'mine'].filter(Boolean).join(' ');
  const icon = renderToStaticMarkup(<Icon name={kindMeta(s.kind).icon} className="h-full w-full" />);
  el.innerHTML = `<div class="${cls}" style="--c:${color};--s:${size}px"><span class="lolli-ring"></span><span class="lolli-head">${icon}</span><span class="lolli-stem"></span><span class="lolli-foot"></span></div>`;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return el;
}

// Ink-drawn landmark with a hand-lettered caption; tapping it flies in.
function landmarkElement(a: (typeof LANDMARK_ART)[number], onClick: () => void): HTMLElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'landmark-art';
  el.setAttribute('aria-label', a.name);
  el.innerHTML = `${renderToStaticMarkup(
    <svg viewBox={`0 0 ${a.w} ${a.h}`} width={a.w} height={a.h} aria-hidden="true">
      {a.art}
    </svg>,
  )}<span class="landmark-caption">${a.name}</span>`;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return el;
}

const toLinks = (sparks: PublicSpark[]): FeatureCollection => {
  const byId = new Map(sparks.map((s) => [s.id, s]));
  return {
    type: 'FeatureCollection',
    features: sparks.flatMap((s) => {
      const p = s.parentId ? byId.get(s.parentId) : undefined;
      // Ripple links only for explicit parent links where both ends are public.
      return p ? [{ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: [[p.lng!, p.lat!], [s.lng!, s.lat!]] } }] : [];
    }),
  };
};

export default function CityPulse() {
  const { sparks, sparksError, refreshSparks, toast } = useApp();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [sizeBucket, setSizeBucket] = useState(32);
  const [cat, setCat] = useState<string | null>(null);
  const [time, setTime] = useState<TimeFilter>('all');
  const [showDemo, setShowDemo] = useState(true);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [selected, setSelected] = useState<PublicSpark | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [geoErr, setGeoErr] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(() => {
    try {
      return localStorage.getItem('munison-map-hint') !== '1';
    } catch {
      return false;
    }
  });
  const dismissHint = () => {
    setShowHint(false);
    try {
      localStorage.setItem('munison-map-hint', '1');
    } catch {
      /* hint returns next visit */
    }
  };
  const pickRef = useRef(pickMode);
  pickRef.current = pickMode;

  const filtered = useMemo(() => {
    const now = Date.now();
    return sparks.filter(
      (s) =>
        s.lat !== null &&
        s.lng !== null &&
        (!cat || s.category === cat) &&
        (showDemo || !s.isDemo) &&
        (time === 'all' || now - Date.parse(s.createdAt) < (time === '24h' ? 86400_000 : 7 * 86400_000)),
    );
  }, [sparks, cat, time, showDemo]);

  useEffect(() => {
    if (!mapEl.current || map.current) return;
    let cancelled = false;
    loadMunisonStyle()
      .then((style) => {
        if (cancelled || !mapEl.current) return;
        const m = new MLMap({
          container: mapEl.current,
          style,
          center: [MUNICH_CENTER[1], MUNICH_CENTER[0]],
          zoom: reducedMotion() ? 12.8 : 11.2,
          minZoom: 8.5,
          maxZoom: 18,
          maxBounds: [
            [REGION_BOUNDS[0][1] - 0.4, REGION_BOUNDS[0][0] - 0.25],
            [REGION_BOUNDS[1][1] + 0.4, REGION_BOUNDS[1][0] + 0.25],
          ],
          attributionControl: { compact: true },
        });
        map.current = m;
        // Watercolour textures are painted on demand the first time the style asks for them.
        m.on('styleimagemissing', (e) => {
          const make = TEXTURES[e.id];
          if (make && !m.hasImage(e.id)) m.addImage(e.id, make(), { pixelRatio: 2 });
        });
        const container = m.getContainer();
        const applyZoom = () => {
          const z = m.getZoom();
          container.style.setProperty('--lm-scale', String(landmarkScale(z)));
          container.classList.toggle('far', z < 11.3);
        };
        applyZoom();
        m.on('zoom', applyZoom);
        m.on('zoomend', () => setSizeBucket(sizeFor(m.getZoom())));
        m.on('click', (e: MapMouseEvent) => {
          if (pickRef.current) {
            setPickMode(false);
            nav(`/spread/spark?lat=${e.lngLat.lat.toFixed(4)}&lng=${e.lngLat.lng.toFixed(4)}`);
            return;
          }
          const hit = m.queryRenderedFeatures(e.point, { layers: ['districts-fill', 'landkreise-fill'] })[0];
          if (hit) setDistrict(String(hit.properties.code));
        });
        m.on('load', () => {
          // The background layer never fires styleimagemissing, so every texture is added up front.
          for (const [id, make] of Object.entries(TEXTURES)) if (!m.hasImage(id)) m.addImage(id, make(), { pixelRatio: 2 });
          m.setPaintProperty('background', 'background-pattern', 'wc-land');
          const firstLabel = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
          // Drawn trees over parks and woods.
          m.addLayer({ id: 'park-trees', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', minzoom: 12, paint: { 'fill-pattern': 'trees' } }, firstLabel);
          m.addLayer({ id: 'wood-trees', type: 'fill', source: 'openmaptiles', 'source-layer': 'landcover', minzoom: 12, filter: ['in', ['get', 'class'], ['literal', ['wood', 'grass']]], paint: { 'fill-pattern': 'trees' } }, firstLabel);
          // Area outlines: city districts as faint ink, Landkreise as a dashed ink line.
          m.addSource('districts', { type: 'geojson', data: '/data/districts.geojson' });
          m.addSource('landkreise', { type: 'geojson', data: '/data/landkreise.geojson' });
          m.addLayer({ id: 'landkreise-fill', type: 'fill', source: 'landkreise', paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.0001 } }, firstLabel);
          m.addLayer({ id: 'landkreise-line', type: 'line', source: 'landkreise', paint: { 'line-color': '#1f2b2b', 'line-opacity': 0.45, 'line-width': 1.4, 'line-dasharray': [3, 2] } }, firstLabel);
          m.addLayer({ id: 'districts-fill', type: 'fill', source: 'districts', paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.0001 } }, firstLabel);
          m.addLayer({ id: 'districts-line', type: 'line', source: 'districts', paint: { 'line-color': '#1f2b2b', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0.1, 13, 0.2], 'line-width': 0.8, 'line-dasharray': [1, 2] } }, firstLabel);
          // Ripple links drawn like the railway lines on an illustrated city map.
          m.addSource('links', { type: 'geojson', data: toLinks([]) });
          m.addLayer({ id: 'links-casing', type: 'line', source: 'links', paint: { 'line-color': '#1f2b2b', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3, 15, 5] } });
          m.addLayer({ id: 'links', type: 'line', source: 'links', paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.6, 15, 2.8], 'line-dasharray': [1.4, 1.4] } });
          for (const a of LANDMARK_ART)
            new Marker({ element: landmarkElement(a, () => m.flyTo({ center: [a.lng, a.lat], zoom: 15.2, duration: 1400 })), anchor: 'bottom' }).setLngLat([a.lng, a.lat]).addTo(m);
          setReady(true);
          if (!reducedMotion()) m.flyTo({ zoom: 12.8, duration: 2400, curve: 1.2 });
        });
      })
      .catch((e) => setMapError(errorMessage(e)));
    return () => {
      cancelled = true;
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      map.current?.remove();
      map.current = null;
    };
  }, [nav]);

  // Sparks: heat layer, ripple links and one bubble per Spark.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    (m.getSource('links') as GeoJSONSource | undefined)?.setData(toLinks(filtered));
    markers.current.forEach((mk) => mk.remove());
    markers.current = filtered.map((s) => new Marker({ element: bubbleElement(s, sizeBucket, () => {
      setSelected(s);
      setShowHint(false);
    }), anchor: 'bottom' }).setLngLat([s.lng!, s.lat!]).addTo(m));
  }, [filtered, ready, sizeBucket]);

  useEffect(() => {
    const focus = params.get('focus');
    if (!focus || !map.current || !ready) return;
    const s = sparks.find((x) => x.id === focus);
    if (s?.lat) {
      map.current.flyTo({ center: [s.lng!, s.lat], zoom: 15.5, duration: 1400 });
      setSelected(s);
    }
  }, [params, sparks, ready]);

  useEffect(() => {
    if (view === 'map') setTimeout(() => map.current?.resize(), 50);
  }, [view]);

  function locate() {
    setGeoErr(null);
    if (!navigator.geolocation) return setGeoErr('Location isn’t available here; the map works fine without it.');
    navigator.geolocation.getCurrentPosition(
      (p) => map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 14.5, duration: 1400 }),
      () => setGeoErr('Location permission denied. No problem: explore the map by hand.'),
      { timeout: 8000, maximumAge: 600000 },
    );
  }

  const focusSpark = (s: PublicSpark) => {
    dismissHint();
    map.current?.flyTo({ center: [s.lng!, s.lat!], zoom: 15.5, duration: 1400 });
    setSelected(s);
  };

  const districtSparks = district ? sparks.filter((s) => s.districtCode === district || (s.lat && resolveProfile({ point: [s.lat, s.lng!] }).districtCode === district)) : [];
  const districtProfile = district ? getProfile(resolveProfile({ districtCode: district }).profileId) : null;
  const sample = districtSparks[0]?.dna ?? { motif: [0, 2, 3, 5, 3, 5], durations: [1, 0.5, 0.5, 1, 1, 2] };
  const recentCards = [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
  const chip = (active: boolean) => `glass pointer-events-auto shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${active ? '!bg-forest !text-cream !border-forest' : 'text-forest hover:bg-white'}`;

  return (
    <div className="relative h-[calc(100dvh-8.5rem)] overflow-hidden bg-[#3f9db3] md:h-screen">
      {/* MapLibre sets position:relative on its container, so the container sits inside an absolute wrapper. */}
      <div className={`absolute inset-0 ${view === 'map' ? '' : 'invisible'}`}>
        <div ref={mapEl} className="h-full w-full" aria-label="Map of Munich with public Sparks" />
        <div className="paper-grain pointer-events-none absolute inset-0" aria-hidden />
      </div>
      {!ready && !mapError && view === 'map' && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="relative flex h-5 w-5">
            <span className="ripple-ring absolute inline-flex h-full w-full rounded-full bg-gold" />
            <span className="relative inline-flex h-5 w-5 rounded-full bg-gold" />
          </span>
        </div>
      )}

      {view === 'list' && (
        <div className="absolute inset-0 z-[550] space-y-3 overflow-y-auto bg-cream px-4 pt-28 pb-28">
          {filtered.length ? filtered.map((s) => <SparkCard key={s.id} spark={s} compact />) : <p className="text-center text-muted">No Sparks match these filters yet.</p>}
        </div>
      )}

      {/* Floating top bar: title, view switch and filters over the map. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[600] space-y-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="glass pointer-events-auto flex items-baseline gap-2 rounded-full py-1.5 pr-3.5 pl-4">
            <h1 className="font-display text-base leading-none font-bold text-forest">CityPulse</h1>
            <span className="text-[11px] font-medium text-muted">{filtered.length} Sparks</span>
          </div>
          <div className="glass pointer-events-auto flex rounded-full p-1" role="group" aria-label="View">
            {(['map', 'list'] as const).map((v) => (
              <button key={v} className={`grid h-8 w-8 place-items-center rounded-full transition ${view === v ? 'bg-forest text-cream' : 'text-forest'}`} aria-pressed={view === v} aria-label={`${v} view`} title={v === 'map' ? 'Map' : 'List'} onClick={() => setView(v)}>
                <Icon name={v} className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
        <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-1" role="group" aria-label="Filters">
          <button className={chip(!cat)} aria-pressed={!cat} onClick={() => setCat(null)}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className={chip(cat === c.id)} aria-pressed={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)}>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLOR[c.id] }} aria-hidden />
                {c.label}
              </span>
            </button>
          ))}
          <select className={`${chip(time !== 'all')} appearance-none`} value={time} onChange={(e) => setTime(e.target.value as TimeFilter)} aria-label="Time range">
            <option value="all">Any time</option>
            <option value="24h">Last 24 h</option>
            <option value="7d">Last 7 days</option>
          </select>
          <button className={chip(showDemo)} aria-pressed={showDemo} onClick={() => setShowDemo(!showDemo)}>Demo</button>
        </div>
        {pickMode && (
          <div className="pointer-events-auto rounded-2xl bg-forest p-3 text-center text-sm text-cream shadow-lg">
            Tap the map where it happened (rounded to ~100 m). <button className="ml-2 underline" onClick={() => setPickMode(false)}>Cancel</button>
          </div>
        )}
        {showHint && view === 'map' && !pickMode && (
          <div className="glass pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-2 rounded-full py-1.5 pr-1.5 pl-3 text-[11px] text-forest">
            <Icon name="listen" className="h-3.5 w-3.5 shrink-0 text-gold-2" />
            <span>
              <strong>Tap a pin</strong> to hear its melody, an area for its sound
            </span>
            <button className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted hover:bg-white hover:text-forest" onClick={dismissHint} aria-label="Got it">
              <Icon name="close" className="h-3 w-3" />
            </button>
          </div>
        )}
        {geoErr && <div className="pointer-events-auto"><ErrorBox message={geoErr} /></div>}
        {mapError && <div className="pointer-events-auto"><ErrorBox message={`The map couldn’t load: ${mapError}. The list view still works.`} onRetry={() => location.reload()} /></div>}
        {sparksError && <div className="pointer-events-auto"><ErrorBox message={sparksError} onRetry={refreshSparks} /></div>}
      </div>

      {view === 'map' && (
        <>
          {/* Floating map controls. */}
          <div className="absolute top-1/2 right-3 z-[600] flex -translate-y-1/2 flex-col gap-2">
            <button className="glass grid h-9 w-9 place-items-center rounded-full text-lg leading-none text-forest transition hover:scale-105" onClick={() => map.current?.zoomIn()} aria-label="Zoom in">+</button>
            <button className="glass grid h-9 w-9 place-items-center rounded-full text-lg leading-none text-forest transition hover:scale-105" onClick={() => map.current?.zoomOut()} aria-label="Zoom out">−</button>
            <button className="glass grid h-9 w-9 place-items-center rounded-full text-forest transition hover:scale-105" onClick={locate} aria-label="Centre on my area (optional)">
              <Icon name="locate" className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom: action button and a swipeable strip of the latest Sparks. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-7 z-[600] space-y-2.5 md:right-16 md:bottom-8 md:flex md:flex-row-reverse md:items-center md:gap-3 md:space-y-0 md:pl-3">
            <div className="flex justify-end px-3 md:shrink-0 md:px-0">
              <button className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-gold px-4 py-2.5 text-sm font-semibold text-forest-2 shadow-[0_8px_20px_-8px_rgba(185,132,42,0.9)] transition hover:-translate-y-0.5" onClick={() => setPickMode(true)}>
                <Icon name="spread" className="h-4 w-4" />
                Leave a Spark
              </button>
            </div>
            {recentCards.length > 0 && (
              <div className="no-scrollbar pointer-events-auto flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1 md:min-w-0 md:flex-1 md:px-0 md:[mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)]" aria-label="Latest Sparks">
                {recentCards.map((s) => (
                  <button key={s.id} className="glass flex w-[15.5rem] shrink-0 snap-start items-center gap-2.5 rounded-2xl p-2 pr-3 text-left transition hover:bg-white" onClick={() => focusSpark(s)}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white ring-2 ring-white" style={{ background: CATEGORY_COLOR[s.category] }}>
                      <Icon name={kindMeta(s.kind).icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] leading-snug font-semibold text-ink">{s.text}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {placeLabel(s)} · {timeAgo(s.createdAt)}
                        {s.isDemo ? ' · demo' : ''}
                      </span>
                    </span>
                    <Icon name="play" className="h-3.5 w-3.5 shrink-0 text-gold-2" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <Sheet open={!!selected} onClose={() => setSelected(null)} title="A Spark in the city">
        {selected && (
          <div className="space-y-3">
            <SparkCard spark={selected} />
            <div className="flex justify-between text-xs">
              <Link to={`/spark/${selected.id}`} className="font-semibold text-forest underline">Open Ripple view</Link>
              {!selected.isMine && (
                <button
                  className="text-muted underline"
                  onClick={async () => {
                    try {
                      await backend.report('spark', selected.id, 'reported from map');
                      toast('Reported. Thank you for keeping MUNISON kind.');
                      setSelected(null);
                      void refreshSparks();
                    } catch (e) {
                      toast(errorMessage(e), 'error');
                    }
                  }}
                >
                  Report
                </button>
              )}
            </div>
          </div>
        )}
      </Sheet>

      <Sheet open={!!district} onClose={() => setDistrict(null)} title={district ? DISTRICT_BY_CODE[district]?.name ?? 'District' : ''}>
        {district && districtProfile && (
          <div className="space-y-4">
            <div className="card flex flex-wrap items-center gap-4 p-4">
              <PlayButton playKey={`district-${district}`} motif={sample} profileId={districtProfile.id} label="Soundscape" />
            </div>
            <p className="text-sm text-muted">
              {districtSparks.length ? `${districtSparks.length} public Spark${districtSparks.length > 1 ? 's' : ''} here.` : 'No public Sparks here yet. Maybe yours will be the first.'} Soundscapes are a creative choice, not an official identity. {isLandkreis(district) ? 'Towns like Garching or Freising share their Landkreis sound.' : 'Parks like Olympiapark or Englischer Garten have their own sound inside the district.'}
            </p>
            <div className="space-y-2">
              {districtSparks.slice(0, 5).map((s) => (
                <button key={s.id} className="block w-full truncate rounded-xl bg-white p-3 text-left text-sm ring-1 ring-forest/10" onClick={() => { setDistrict(null); setSelected(s); }}>
                  {s.text} <span className="text-xs text-muted">· {placeLabel(s)}</span>
                </button>
              ))}
            </div>
            <Link to={`/spread/spark?district=${district}`} className="btn-gold w-full"><WithIcon icon="spread">Leave a Spark in {DISTRICT_BY_CODE[district]?.name}</WithIcon></Link>
          </div>
        )}
      </Sheet>
    </div>
  );
}
