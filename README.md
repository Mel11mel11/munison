# MUNISON — Munich in Unison

**Happiness is contagious. Pass it on. Hear it grow.**

**Live demo: [munison.vercel.app](https://munison.vercel.app)** (no account needed, works best on a phone)

> MUNISON turns kindness in Munich into music: share a good deed, hear it become a melody on the city map, pass it on, and listen as the whole city grows into one song.

**Try it in a minute**
1. Open [CityPulse](https://munison.vercel.app/map) and press **Watch Munich smile** (**Replay** on phones) to hear today's Sparks play as one piece.
2. Tap a pin to hear its melody and see who it inspired.
3. [Leave a Spark](https://munison.vercel.app/spread/spark): one sentence and a place become a melody on the map.
4. Visit [My Ripple](https://munison.vercel.app/me) to hear your own song grow.

Built with React + TypeScript (PWA), Supabase (Postgres, realtime, row-level security), Tone.js for the generative music and MapLibre with OpenStreetMap data.

A mobile-first PWA for HackaTUM (City of Munich challenge). MUNISON turns real positive Munich news into small actions (Daily Good), actions into Sparks on a shared map (CityPulse), and Sparks into music (Happiness DNA, Soundscapes, City Heartbeat). Happiness spreads through three paths: **Leave a Spark**, **Dear Stranger** and **Pass It On** (QR).

Not an official City of Munich service. No partnership is implied.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173 — local demo mode, no backend needed
```

Without Supabase variables the app runs in **local demo mode**: all data lives in the browser's localStorage. Tabs of the same browser share it, so you can play two people on one laptop (My Ripple → Guest A / Guest B). Cross-device features (a second phone claiming a QR or Dear Stranger message) need Supabase.

## Supabase mode (shared backend, two-phone demo)

1. Create a Supabase project. In Auth settings, enable **anonymous sign-ins**.
2. Run `supabase/migrations/20261128000000_init.sql`, then `supabase/seed.sql` in the SQL editor (or `supabase db push` + `psql -f supabase/seed.sql` with the CLI).
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (anon key only, never the service-role key).
4. Set `VITE_PUBLIC_ORIGIN` to your deployed HTTPS URL so QR codes point at it.
5. `npm run build` and deploy `dist/` to Vercel/Netlify (SPA fallback to `index.html`).

Automatic deploys: `.github/workflows/deploy.yml` builds and deploys to Vercel on every push to `main` (tests run first). It needs a `VERCEL_TOKEN` repository secret; the Supabase build settings come from the Vercel project's environment variables.

Demo reset (server-side only): `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run demo:reset`.

### Positivity Radar (optional, server-side)

`supabase/functions/positivity-radar` fetches articles (from `urls` in the request or RSS feeds in `RADAR_SOURCES`), asks Claude (`claude-opus-5-5`, structured JSON output) for a grounded summary and a safe mission, validates with Zod, checks that the evidence quote appears verbatim in the article, dedupes by canonical URL and content hash, and stores the result as `pending` (or `published` with `RADAR_AUTO_PUBLISH=true`).

```bash
supabase secrets set ANTHROPIC_API_KEY=… RADAR_ADMIN_SECRET=… RADAR_SOURCES=https://…/feed.xml
# JWT verification must be off for this function (it checks x-radar-secret itself)
supabase functions deploy positivity-radar
curl -X POST "$SUPABASE_URL/functions/v1/positivity-radar" -H "x-radar-secret: $RADAR_ADMIN_SECRET" -d '{"urls":["https://ru.muenchen.de/…"]}'
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type-check + production PWA build (manifest, service worker) |
| `npm test` | Unit tests (Vitest): DNA determinism and inheritance, profile resolution, Heartbeat day boundary, news dedupe, schemas, moderation |
| `npm run test:sql` | Applies migration + seed to a scratch Postgres DB and runs RLS/RPC checks plus a 4-session concurrent-claim race. Needs Docker Postgres: `PG_CONTAINER=<container> npm run test:sql` |
| `npm run seed:sql` | Regenerates `supabase/seed.sql` from the TypeScript seed |
| `npm run icons` | Regenerates PWA icons from `public/icons/icon.svg` |

## Architecture

- React 19 + TypeScript + Vite 8, Tailwind 4, vite-plugin-pwa, Leaflet, Tone.js, qrcode.react, qr-scanner, Zod.
- `src/lib/db` — one `Backend` interface, two implementations: `local.ts` (browser) and `supabase.ts` (RPCs). All privileged writes are `SECURITY DEFINER` Postgres functions; gifts and reactions have no table access at all, so recipients and senders never see each other's ids.
- `src/features/music` — `dna.ts` (deterministic motif from spark id + algorithm version; children keep the parent's first 3–4 notes and rhythm), `engine.ts` (Tone.js synthesis per Soundscape, starts only on user action), `heartbeat.ts` (daily composition at a shared 96 BPM, Europe/Berlin day, capped sample).
- `src/lib/geo/places.ts` — official district boundaries (Open Data München) + hand-drawn landmark outlines; landmark → district → default profile resolution. Public points are rounded to ~100 m.
- `supabase/migrations` — schema, RLS, RPCs (atomic `FOR UPDATE SKIP LOCKED` random claim, single-claim hashed QR tokens with 7-day expiry, idempotent mission completion, report threshold, demo reset).

## Region, soundscapes and your song

- CityPulse covers Munich's 25 Stadtbezirke plus the seven surrounding Landkreise (München, Freising, Dachau, Ebersberg, Erding, Fürstenfeldbruck, Starnberg) and 26 towns such as Garching, Freising and Dachau. Landkreis boundaries come from OpenStreetMap (ODbL); town coordinates from OpenStreetMap/Nominatim.
- Every Stadtbezirk and Landkreis has its own soundscape (lead instrument, rhythm, bass, harmony, tempo); a test enforces that no two are identical.
- **Your song** (My Ripple, teaser on Discover) grows with every kind contribution: Sparks, completed Daily Goods, gifts received and SmileBacks all count the same. Layers unlock at 1, 3, 5, 8, 12 and 18 contributions (melody, bass, harmony, rhythm, echoes of received gifts, sparkles). The melody is made of your own Sparks' motifs, so every song is different.
- CityPulse is an illustrated, watercolour-style map: MapLibre GL with OpenFreeMap vector tiles (no API key) repainted at runtime with canvas-generated watercolour and tree textures, ink-drawn Munich landmarks, lollipop pins per Spark (no number clusters) and rail-style Ripple links.
- Live Supabase update for this: `supabase/patches/2026-11-28-landkreise.sql` (idempotent).

## Data and sources

- `src/data/news.verified.json` — 10 real stories retrieved 2026-11-28, 9 from the official Rathaus Umschau and 1 from stadt.muenchen.de.
- `src/data/news.az.json` — 8 real stories from Abendzeitung München's good-news series "Das ist gut" (AZ Plus articles skipped). Süddeutsche Zeitung was not used: sueddeutsche.de blocks Anthropic's crawler.
- Each story has the original URL, publication date, the German title plus an English translation, an English summary and a ≤15-word verbatim evidence quote checked against the fetched page; missions are AI-suggested and labelled. Shown as "verified cached stories".
- Live Supabase update for these: run `supabase/patches/2026-11-28-english-titles.sql` once in the SQL editor (idempotent).
- District boundaries: Landeshauptstadt München, opendata.muenchen.de (`vablock_stadtbezirke_opendata`), Datenlizenz Deutschland – Namensnennung 2.0, converted to WGS84 and simplified.
- Map: OpenFreeMap vector tiles (© OpenMapTiles, data © OpenStreetMap contributors). Check OpenFreeMap's fair-use terms before a large public launch.
- **Demo content**: 12 Sparks and 3 Dear Stranger messages are invented examples, labelled "◌ Demo" everywhere they appear.

## Demo walkthrough (≈4 min)

1. **Discover** → BrightSide story (real, sourced) → *Do a little good* → *I'll do it* → *I did it* → leave a Spark at Olympiapark → play its motif → *See it on CityPulse*.
2. **Spread → Dear Stranger**: write a message. On phone 2 (or a Guest B tab): **Happy Mail → Open a surprise** → it arrives with its melody → *Made me smile*. Back on phone 1: **My Ripple** shows the anonymous SmileBack.
3. **Spread → Pass It On**: create a gift, scan the QR with phone 2's camera → claim → *Pass the joy on* → leave a linked Spark in Schwabing. Scanning again from a third device shows "already opened".
4. **Listen**: pick the Olympiapark Spark, play it as Olympiapark, then Schwabing — same notes, new sound. Then play the **City Heartbeat**.

## Known limitations

- Positivity Radar is deployed on the Supabase project and was run on five real Rathaus Umschau articles (2026-11-28): positive stories were stored as `pending`, a labour-market statistics report was rejected with a reason, and an already-known URL was skipped. There is no review UI yet; approve a pending story in the SQL editor with `update news set status = 'published' where id = '…'; update missions set status = 'published' where news_id = '…';`. Newer Supabase projects need `supabase/migrations/20261128020000_radar_service_role_grants.sql` for the function to write.
- Supabase mode was tested on plain PostgreSQL 16 with an auth stub (`supabase/tests/auth_stub.sql`), not on a hosted Supabase project; realtime and anonymous auth are therefore untested end to end.
- Moderation is a conservative keyword/pattern filter, not a moderation service. Three reports pull a Spark into review; there is no reviewer UI yet.
- QR scanning on a physical second phone needs a deployed HTTPS URL; it was not tested on real devices.
- Landmark outlines are approximate. Sound profiles are creative choices, not official identities.
- English only; German localisation is not implemented.
- A prototype is not a GDPR compliance certification.
