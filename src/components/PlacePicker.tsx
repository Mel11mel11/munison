import { useState } from 'react';
import { DISTRICTS, DISTRICT_BY_CODE, LANDKREISE, LANDMARKS, LANDMARK_BY_ID, TOWNS, TOWN_LANDKREIS, districtAt, resolveProfile, type LatLng } from '../lib/geo/places';
import { getProfile } from '../data/soundscapes';
import type { PlaceChoice } from '../features/spread/compose';
import { WithIcon } from './NavIcons';

// Location is always a public landmark, a district centre or a coarse point; never live tracking.
export function PlacePicker({ value, onChange }: { value: PlaceChoice | null; onChange: (p: PlaceChoice | null) => void }) {
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const selected = value?.landmarkId ? `l:${value.landmarkId}` : value?.districtCode ? `d:${value.districtCode}` : '';
  const res = value ? resolveProfile({ point: value.point, districtCode: value.districtCode, landmarkId: value.landmarkId }) : null;

  function useMyArea() {
    setGeoMsg('Finding your area…');
    if (!navigator.geolocation) return setGeoMsg('Location is not available on this device. Please pick a place from the list.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: LatLng = [pos.coords.latitude, pos.coords.longitude];
        const d = districtAt(p);
        if (!d) return setGeoMsg('You seem to be outside Munich and its Landkreise. Please pick a place from the list.');
        // Only the district is kept, never the exact position.
        onChange({ landmarkId: null, districtCode: d.code, point: d.center });
        setGeoMsg(`Using your district: ${d.name}. Your exact position is not stored.`);
      },
      () => setGeoMsg('Location permission was denied. No problem: pick a place from the list.'),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  }

  return (
    <div className="space-y-2">
      <select
        className="input"
        value={selected}
        aria-label="Public place"
        onChange={(e) => {
          const v = e.target.value;
          if (!v) return onChange(null);
          const [k, id] = v.split(':');
          if (k === 'l') onChange({ landmarkId: id, districtCode: TOWN_LANDKREIS[id] ?? null, point: LANDMARK_BY_ID[id].center });
          else onChange({ landmarkId: null, districtCode: id, point: DISTRICT_BY_CODE[id].center });
        }}
      >
        <option value="">Choose a public place…</option>
        <optgroup label="Recognisable places">
          {LANDMARKS.map((l) => (
            <option key={l.id} value={`l:${l.id}`}>
              {l.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Districts (Stadtbezirke)">
          {DISTRICTS.map((d) => (
            <option key={d.code} value={`d:${d.code}`}>
              {d.code} · {d.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Landkreise around Munich">
          {LANDKREISE.map((d) => (
            <option key={d.code} value={`d:${d.code}`}>
              {d.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Towns around Munich">
          {TOWNS.map((t) => (
            <option key={t.id} value={`l:${t.id}`}>
              {t.name} ({DISTRICT_BY_CODE[t.landkreis]?.name.replace('Landkreis ', 'Lkr. ')})
            </option>
          ))}
        </optgroup>
      </select>
      <button type="button" className="text-sm font-semibold text-forest underline" onClick={useMyArea}>
        <WithIcon icon="locate">Use my area (optional)</WithIcon>
      </button>
      {geoMsg && <p className="text-xs text-muted">{geoMsg}</p>}
      {value?.point && !value.landmarkId && !value.districtCode && <p className="text-xs text-muted">Pinned on the map (rounded to about 100 m).</p>}
      {res && (
        <p className="text-xs text-muted">
          Soundscape: <strong>{getProfile(res.profileId).name}</strong> ({res.source === 'landmark' ? 'place' : res.source === 'district' ? (res.districtCode?.startsWith('LK') ? 'Landkreis' : 'district') : 'Munich default'})
        </p>
      )}
    </div>
  );
}
