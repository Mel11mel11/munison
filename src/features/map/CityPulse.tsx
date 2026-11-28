import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { useApp } from '../../lib/store';
import { CATEGORIES, type PublicSpark } from '../../lib/db';
import { DISTRICT_BY_CODE, REGION_BOUNDS, MUNICH_CENTER, isLandkreis, resolveProfile, placeLabel } from '../../lib/geo/places';
import { Icon, WithIcon } from '../../components/NavIcons';
import { getProfile } from '../../data/soundscapes';
import { kindMeta, SparkCard } from '../../components/SparkCard';
import { Sheet, ErrorBox } from '../../components/ui';
import { PlayButton } from '../../components/MotifPlayer';
import { backend } from '../../lib/db';
import { errorMessage } from '../../lib/store';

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

// Teardrop pin in the category colour with the kind's line icon inside. Every Spark keeps its own pin
// at every zoom level; pins only shrink when zoomed out instead of merging into number bubbles.
function sparkIcon(s: PublicSpark, zoom: number) {
  const scale = zoom <= 10 ? 0.62 : zoom <= 12 ? 0.8 : 1;
  const w = Math.round(32 * scale);
  const h = Math.round(42 * scale);
  const color = CATEGORY_COLOR[s.category] ?? '#294D40';
  const icon = renderToStaticMarkup(<Icon name={kindMeta(s.kind).icon} className="h-full w-full" />);
  const ring = s.isMine ? '#294D40' : '#ffffff';
  const html = `<div class="spark-pin" style="width:${w}px;height:${h}px">
    <svg viewBox="0 0 32 42" width="${w}" height="${h}" aria-hidden="true">
      <path d="M16 41C16 41 2.5 25.5 2.5 15.5a13.5 13.5 0 0 1 27 0C29.5 25.5 16 41 16 41Z" fill="${color}" stroke="${ring}" stroke-width="${s.isMine ? 3 : 2}" ${s.isDemo ? 'stroke-dasharray="4 3"' : ''}/>
      <circle cx="16" cy="15.5" r="9.5" fill="#FAF8F2"/>
    </svg>
    <span class="spark-pin-icon" style="color:${color}">${icon}</span>
  </div>`;
  return L.divIcon({ className: '', html, iconSize: [w, h], iconAnchor: [w / 2, h - 1] });
}

export default function CityPulse() {
  const { sparks, sparksError, refreshSparks, toast } = useApp();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const districtLayer = useRef<L.GeoJSON | null>(null);
  const landkreisLayer = useRef<L.GeoJSON | null>(null);
  const [zoom, setZoom] = useState(12);
  const [cat, setCat] = useState<string | null>(null);
  const [time, setTime] = useState<TimeFilter>('all');
  const [showDemo, setShowDemo] = useState(true);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [selected, setSelected] = useState<PublicSpark | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [geoErr, setGeoErr] = useState<string | null>(null);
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
    const m = L.map(mapEl.current, { center: MUNICH_CENTER, zoom: 12, minZoom: 9, maxBounds: L.latLngBounds(REGION_BOUNDS).pad(0.2), zoomControl: true, keyboard: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · Stadtbezirke: <a href="https://opendata.muenchen.de/">LH München</a> (dl-de/by-2-0) · Landkreise: OSM (ODbL)',
    }).addTo(m);
    m.on('zoomend', () => setZoom(m.getZoom()));
    m.on('click', (e: L.LeafletMouseEvent) => {
      if (!pickRef.current) return;
      setPickMode(false);
      nav(`/spread/spark?lat=${e.latlng.lat.toFixed(4)}&lng=${e.latlng.lng.toFixed(4)}`);
    });
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    fetch('/data/districts.geojson')
      .then((r) => r.json())
      .then((geo) => {
        districtLayer.current = L.geoJSON(geo, {
          style: () => ({ color: '#294D40', weight: 1, opacity: 0.35, fillColor: '#DDA63D', fillOpacity: 0.04 }),
          onEachFeature: (f, lyr) => {
            lyr.on('click', (e) => {
              if (pickRef.current) return;
              L.DomEvent.stopPropagation(e);
              setDistrict(f.properties.code);
            });
            (lyr as L.Path).bindTooltip(f.properties.name, { sticky: true, direction: 'top', opacity: 0.85 });
          },
        }).addTo(m);
        districtLayer.current.bringToBack();
      })
      .catch(() => undefined);
    fetch('/data/landkreise.geojson')
      .then((r) => r.json())
      .then((geo) => {
        landkreisLayer.current = L.geoJSON(geo, {
          style: () => ({ color: '#294D40', weight: 2, opacity: 0.75, dashArray: '8 6', fillColor: '#679CBA', fillOpacity: 0.06 }),
          onEachFeature: (f, lyr) => {
            lyr.on('click', (e) => {
              if (pickRef.current) return;
              L.DomEvent.stopPropagation(e);
              setDistrict(f.properties.code);
            });
            (lyr as L.Path).bindTooltip(f.properties.name, { sticky: true, direction: 'top', opacity: 0.85 });
          },
        }).addTo(m);
        landkreisLayer.current.bringToBack();
      })
      .catch(() => undefined);
    return () => {
      m.remove();
      map.current = null;
    };
  }, [nav]);

  // District shading shows activity neutrally: more Sparks, warmer fill; empty districts stay plain.
  useEffect(() => {
    if (!districtLayer.current) return;
    const counts = new Map<string, number>();
    filtered.forEach((s) => s.districtCode && counts.set(s.districtCode, (counts.get(s.districtCode) ?? 0) + 1));
    districtLayer.current.setStyle((f) => ({ color: '#294D40', weight: 1, opacity: 0.35, fillColor: '#DDA63D', fillOpacity: 0.04 + Math.min(0.2, (counts.get(f?.properties.code) ?? 0) * 0.05) }));
  }, [filtered]);

  useEffect(() => {
    const lg = layer.current;
    if (!lg) return;
    lg.clearLayers();
    const byId = new Map(filtered.map((s) => [s.id, s]));
    // Ripple edges only for explicit parent links where both ends are public.
    for (const s of filtered) {
      const p = s.parentId ? byId.get(s.parentId) : undefined;
      if (p) L.polyline([[p.lat!, p.lng!], [s.lat!, s.lng!]], { color: '#DDA63D', weight: 2, dashArray: '4 6', opacity: 0.8 }).addTo(lg);
    }
    for (const s of filtered) {
      L.marker([s.lat!, s.lng!], { icon: sparkIcon(s, zoom), title: `${kindMeta(s.kind).label}: ${s.text}`, keyboard: true, riseOnHover: true })
        .on('click', () => setSelected(s))
        .addTo(lg);
    }
  }, [filtered, zoom]);

  useEffect(() => {
    const focus = params.get('focus');
    if (!focus || !map.current) return;
    const s = sparks.find((x) => x.id === focus);
    if (s?.lat) {
      map.current.setView([s.lat, s.lng!], 15);
      setSelected(s);
    }
  }, [params, sparks]);

  useEffect(() => {
    if (view === 'map') setTimeout(() => map.current?.invalidateSize(), 50);
  }, [view]);

  function locate() {
    setGeoErr(null);
    if (!navigator.geolocation) return setGeoErr('Location isn’t available here; the map works fine without it.');
    navigator.geolocation.getCurrentPosition(
      (p) => map.current?.setView([p.coords.latitude, p.coords.longitude], 14),
      () => setGeoErr('Location permission denied. No problem: explore the map by hand.'),
      { timeout: 8000, maximumAge: 600000 },
    );
  }

  const districtSparks = district ? sparks.filter((s) => s.districtCode === district || (s.lat && resolveProfile({ point: [s.lat, s.lng!] }).districtCode === district)) : [];
  const districtProfile = district ? getProfile(resolveProfile({ districtCode: district }).profileId) : null;
  const sample = districtSparks[0]?.dna ?? { motif: [0, 2, 3, 5, 3, 5], durations: [1, 0.5, 0.5, 1, 1, 2] };

  return (
    <div className="relative flex h-[calc(100dvh-8.5rem)] flex-col md:h-screen">
      <div className="z-[500] space-y-2 border-b border-forest/10 bg-cream/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold text-forest">CityPulse</h1>
            <p className="text-xs text-muted">See Munich smile · {filtered.length} public Sparks shown · community-reported</p>
          </div>
          <div className="flex gap-1">
            <button className="chip" aria-pressed={view === 'map'} onClick={() => setView('map')}>Map</button>
            <button className="chip" aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
          </div>
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filters">
          <button className="chip shrink-0" aria-pressed={!cat} onClick={() => setCat(null)}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className="chip shrink-0" aria-pressed={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)}>
              <WithIcon icon={c.icon}>{c.label}</WithIcon>
            </button>
          ))}
          <select className="chip shrink-0 bg-transparent" value={time} onChange={(e) => setTime(e.target.value as TimeFilter)} aria-label="Time range">
            <option value="all">Any time</option>
            <option value="24h">Last 24 h</option>
            <option value="7d">Last 7 days</option>
          </select>
          <button className="chip shrink-0" aria-pressed={showDemo} onClick={() => setShowDemo(!showDemo)}>Demo Sparks</button>
        </div>
      </div>

      {sparksError && <div className="p-3"><ErrorBox message={sparksError} onRetry={refreshSparks} /></div>}

      <div className={`relative flex-1 ${view === 'map' ? '' : 'hidden'}`}>
        <div ref={mapEl} className="absolute inset-0" aria-label="Map of Munich with public Sparks" />
        {pickMode && <div className="absolute inset-x-4 top-3 z-[600] rounded-2xl bg-forest p-3 text-center text-sm text-cream shadow-lg">Tap the map where it happened (rounded to ~100 m). <button className="ml-2 underline" onClick={() => setPickMode(false)}>Cancel</button></div>}
        {geoErr && <div className="absolute inset-x-4 top-3 z-[600]"><ErrorBox message={geoErr} /></div>}
        <div className="absolute right-3 bottom-4 z-[600] flex flex-col items-end gap-2">
          <button className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-md" onClick={locate} aria-label="Centre on my area (optional)"><Icon name="locate" className="h-5 w-5 text-forest" /></button>
          <button className="btn-gold shadow-lg" onClick={() => setPickMode(true)}><WithIcon icon="spread">Leave a Spark here</WithIcon></button>
        </div>
        <div className="absolute bottom-4 left-3 z-[600] rounded-2xl bg-white/90 p-2 text-[11px] text-muted shadow">
          <div className="flex items-center gap-1.5">Spark, colour = category <span className="inline-block h-3 w-2.5 rounded-t-full rounded-b-sm bg-gold" /></div>
          <div className="flex items-center gap-1.5">Demo Spark <span className="inline-block h-3 w-2.5 rounded-t-full rounded-b-sm border border-dashed border-forest" /></div>
          <div className="flex items-center gap-1.5">Ripple link <span className="inline-block w-4 border-t-2 border-dashed border-gold" /></div>
          <div className="flex items-center gap-1.5">Landkreis border <span className="inline-block w-4 border-t border-dashed border-forest" /></div>
        </div>
      </div>

      {view === 'list' && (
        <div className="flex-1 space-y-3 overflow-y-auto p-4 pb-28">
          {filtered.length ? filtered.map((s) => <SparkCard key={s.id} spark={s} compact />) : <p className="text-center text-muted">No Sparks match these filters yet.</p>}
        </div>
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
