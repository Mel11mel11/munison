import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { coarsen, districtAt, landmarkAt, resolveProfile, setDistrictGeometry } from '../src/lib/geo/places';
import { canonicalUrl, contentHash, dedupe, resolveDistrictHint } from '../src/lib/news/normalize';
import { RadarOutputSchema, VerifiedStorySchema } from '../src/lib/news/schema';
import { moderateText } from '../src/lib/moderation';
import { extractGiftToken } from '../src/features/spread/Scan';
import verified from '../src/data/news.verified.json';
import abendzeitung from '../src/data/news.az.json';

beforeAll(() => {
  const geo = JSON.parse(readFileSync(new URL('../public/data/districts.geojson', import.meta.url), 'utf8'));
  setDistrictGeometry(geo.features);
});

describe('geography and profile resolution', () => {
  it('finds official districts from points', () => {
    expect(districtAt([48.1374, 11.5755])?.name).toBe('Altstadt-Lehel'); // Marienplatz
    expect(districtAt([48.1625, 11.5866])?.name).toMatch(/Schwabing/); // Münchner Freiheit area
    expect(districtAt([48.3, 11.9])).toBeNull();
  });

  it('resolves landmark first, district second, default last', () => {
    expect(resolveProfile({ point: [48.1747, 11.551] })).toMatchObject({ profileId: 'olympiapark', source: 'landmark' });
    expect(resolveProfile({ point: [48.165, 11.604] })).toMatchObject({ profileId: 'englischer-garten', source: 'landmark' });
    expect(resolveProfile({ point: [48.1655, 11.5735] })).toMatchObject({ profileId: 'schwabing', source: 'district' });
    expect(resolveProfile({ districtCode: '15' })).toMatchObject({ profileId: 'trudering', source: 'district' });
    expect(resolveProfile({})).toMatchObject({ profileId: 'default', source: 'default' });
    expect(resolveProfile({ landmarkId: 'isar', districtCode: '04' }).profileId).toBe('isar');
    expect(landmarkAt([48.129, 11.5775])?.id).toBe('isar');
  });

  it('coarsens public points to ~100 m', () => {
    expect(coarsen([48.137412, 11.575534])).toEqual([48.137, 11.576]);
  });
});

describe('news pipeline helpers', () => {
  it('canonicalises URLs and strips tracking', () => {
    expect(canonicalUrl('http://www.Example.de/a/?utm_source=x&b=2&a=1#top')).toBe('https://example.de/a?a=1&b=2');
  });

  it('dedupes by canonical URL and by content hash', () => {
    const out = dedupe([
      { url: 'https://ru.muenchen.de/2026/1?utm_medium=rss', title: 'Neuer Park', body: 'Text' },
      { url: 'https://ru.muenchen.de/2026/1', title: 'Other', body: 'x' },
      { url: 'https://other.de/copy', title: 'Neuer  Park!', body: 'text' },
      { url: 'not a url', title: 'bad' },
      { url: 'https://ru.muenchen.de/2026/2', title: 'Second', body: 'y' },
    ]);
    expect(out.map((o) => o.url)).toEqual(['https://ru.muenchen.de/2026/1?utm_medium=rss', 'https://ru.muenchen.de/2026/2']);
    expect(contentHash('A b', 'c')).toBe(contentHash('a  B!', 'C'));
  });

  it('resolves district hints only against known geography', () => {
    expect(resolveDistrictHint('Schwabing-Freimann')).toEqual({ districtCode: '12', landmarkId: null });
    expect(resolveDistrictHint('Olympiapark')).toEqual({ districtCode: null, landmarkId: 'olympiapark' });
    expect(resolveDistrictHint('Johanneskirchen-Englschalking')).toEqual({ districtCode: null, landmarkId: null });
    expect(resolveDistrictHint(null)).toEqual({ districtCode: null, landmarkId: null });
  });

  it('every bundled verified story passes the schema', () => {
    for (const s of [...(verified as unknown[]), ...(abendzeitung as unknown[])]) expect(VerifiedStorySchema.safeParse(s).success).toBe(true);
  });

  it('rejects radar output that breaks the schema', () => {
    expect(RadarOutputSchema.safeParse({ relevant: true, positive: true, title: 'x', summary: 'y', category: 'joy', districtHint: null, evidence: 'e', mission: null, rejectionReason: null }).success).toBe(false);
  });
});

describe('moderation', () => {
  it('accepts kind text and rejects links, contacts and insults', () => {
    expect(moderateText('  You made my day,  thank you! ').ok).toBe(true);
    expect(moderateText('visit www.spam.com').ok).toBe(false);
    expect(moderateText('write me at a@b.de').ok).toBe(false);
    expect(moderateText('call +49 170 1234567').ok).toBe(false);
    expect(moderateText('you idiot').ok).toBe(false);
    expect(moderateText('hi').ok).toBe(false);
    expect(moderateText('a'.repeat(300)).ok).toBe(false);
  });
});

describe('gift token parsing', () => {
  it('accepts only MUNISON gift links', () => {
    expect(extractGiftToken('https://munison.app/gift/AbCdEfGhIjKlMnOpQrStUvWx')).toBe('AbCdEfGhIjKlMnOpQrStUvWx');
    expect(extractGiftToken('https://evil.example/login')).toBeNull();
  });
});
