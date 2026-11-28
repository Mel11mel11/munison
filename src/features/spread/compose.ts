import { generateDNA, type Category, type Emotion, type HappinessDNA } from '../music/dna';
import { coarsen, resolveProfile, type LatLng } from '../../lib/geo/places';
import type { NewSpark, SparkKind } from '../../lib/db';

export interface PlaceChoice {
  landmarkId: string | null;
  districtCode: string | null;
  point: LatLng | null;
}

export function buildSpark(opts: {
  id?: string;
  kind: SparkKind;
  category: Category;
  text: string;
  emotion: Emotion | null;
  visibility: 'public' | 'private';
  place: PlaceChoice | null;
  parent?: { id: string; dna: HappinessDNA } | null;
  missionId?: string | null;
}): NewSpark {
  const id = opts.id ?? crypto.randomUUID();
  const res = resolveProfile({ point: opts.place?.point ?? null, districtCode: opts.place?.districtCode ?? null, landmarkId: opts.place?.landmarkId ?? null });
  const point = opts.place?.point ? coarsen(opts.place.point) : null;
  return {
    id,
    parentId: opts.parent?.id ?? null,
    missionId: opts.missionId ?? null,
    kind: opts.kind,
    category: opts.category,
    text: opts.text,
    emotion: opts.emotion,
    visibility: opts.visibility,
    districtCode: res.districtCode,
    landmarkId: res.landmarkId,
    lat: opts.visibility === 'public' ? point?.[0] ?? null : null,
    lng: opts.visibility === 'public' ? point?.[1] ?? null : null,
    dna: generateDNA({ sparkId: id, category: opts.category, emotion: opts.emotion, profileId: res.profileId, parent: opts.parent ? { ...opts.parent.dna, id: opts.parent.id } : undefined }),
  };
}
