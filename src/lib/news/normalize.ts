import { DISTRICTS, LANDKREISE, LANDMARKS, TOWNS } from '../geo/places';

const TRACKING = /^(utm_|fbclid$|gclid$|mc_|ref$|ref_src$)/i;

export function canonicalUrl(raw: string): string {
  const u = new URL(raw.trim());
  u.hash = '';
  u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
  u.protocol = 'https:';
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  if (u.pathname.length > 1 && u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
  return u.toString();
}

export function normalizeText(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Cheap stable content fingerprint (FNV-1a over normalised text); collisions only cost a skipped duplicate.
export function contentHash(title: string, body: string): string {
  const s = normalizeText(`${title} ${body}`).slice(0, 4000);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function dedupe<T extends { url: string; title: string; body?: string }>(items: T[], seen: { urls: Set<string>; hashes: Set<string> } = { urls: new Set(), hashes: new Set() }): T[] {
  const out: T[] = [];
  for (const it of items) {
    let url: string;
    try {
      url = canonicalUrl(it.url);
    } catch {
      continue;
    }
    const hash = contentHash(it.title, it.body ?? '');
    if (seen.urls.has(url) || seen.hashes.has(hash)) continue;
    seen.urls.add(url);
    seen.hashes.add(hash);
    out.push(it);
  }
  return out;
}

// Resolves a free-text hint against known geography; unknown hints become null rather than a guess.
export function resolveDistrictHint(hint: string | null | undefined): { districtCode: string | null; landmarkId: string | null } {
  if (!hint) return { districtCode: null, landmarkId: null };
  const h = normalizeText(hint);
  const lm = LANDMARKS.find((l) => normalizeText(l.name) === h || h.includes(normalizeText(l.name)));
  if (lm) return { districtCode: null, landmarkId: lm.id };
  const t = TOWNS.find((x) => normalizeText(x.name) === h);
  if (t) return { districtCode: t.landkreis, landmarkId: t.id };
  const d = [...DISTRICTS, ...LANDKREISE].find((x) => normalizeText(x.name) === h || normalizeText(x.name) === `landkreis ${h}`);
  if (d) return { districtCode: d.code, landmarkId: null };
  const partial = DISTRICTS.filter((x) => normalizeText(x.name).split(' ').includes(h));
  return { districtCode: partial.length === 1 ? partial[0].code : null, landmarkId: null };
}
