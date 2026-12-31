# Dev setup

Every command here was run from a fresh clone before it was written down (macOS, 2026-12-30).

## Requirements

- Node 24 (`.nvmrc` says 24; they also ran on Node v26.13.0 with npm 11.20.0).
- Run everything from `web/`.
- No environment variable is required. `web/.env.example` lists the optional names, no values; copy it to `web/.env.local`.

## Commands

```
cd web
npm ci                  # install from the lockfile
npm run dev             # dev server, http://localhost:3000 by default
npm run lint            # ESLint
npx tsc --noEmit        # type check
npm test                # Vitest
npm run sync            # copy brand/ and config/ into web/
npm run sync:check      # exit 1 if a copy differs from its source
npm run build           # production build
npm run start           # serve the build, http://localhost:3000 by default
```

From the repo root: `bash scripts/check-rebrand.sh` fails if an old name or old font appears outside `scripts/rebrand-allowlist.txt`.

## Vercel

- Root Directory: `web`.
- Framework: Next.js (`web/vercel.json` sets it).
- Nothing in `web/` reads `../`: the build passes from a copy of `web/` placed outside the repo.
- Project setup, environment variable names, preview deploys and analytics: [DEPLOY.md](DEPLOY.md).

## Two facts

- Never edit `web/generated/` or the copies in `web/public/` (icons, manifest, og image, fonts, scenery, `brand/` SVGs) or `web/tokens.css` by hand. Change `brand/` or `config/`, then run `npm run sync`.
- The earlier project's parked pages are not part of the public repo. They are not built, linted or tested. Restoring them needs `posthog-js`, `@supabase/supabase-js`, `leaflet`, `react-leaflet`, `@types/leaflet`, `three`, `@react-three/fiber`, `@types/three` and `@paper-design/shaders-react` installed again.

## Environment variables

None is required. The full list, with what each is for, is in `web/.env.example` and [DEPLOY.md](DEPLOY.md): `WW_CONTACT`, `OPENAQ_API_KEY`, `AIRNOW_API_KEY`, `DATA_GOV_IN_API_KEY`, `DATA_GOV_SG_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `WEATHERWARDEN_CONFIG_DIR`, and `BASE_URL`, `WARDS`, `PW_CHANNEL` for `npm run check:print` only.

## API rate limit

The public API (`/api/v1/...`) limits each client to 120 requests a minute. IPv4 clients are counted by address, IPv6 clients by their /64. No address is stored or logged: Redis holds an HMAC-SHA256 of it under the Upstash token, and a failed store call logs only the error's name. Over the limit the answer is `429` with `Retry-After` (seconds) and, like every v1 answer, the `attribution` list. Answers carry `RateLimit-Policy: 120;w=60`; the live count is sent only on a 429, because a cached answer would show someone else's count.

The limit is off until `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are both set (Upstash Redis, names only in `.env.example`). With them unset every request passes and no rate limit header is sent. If the store is down, requests pass too. Cached answers are served by the CDN and never reach the limiter.

## Where am I: `POST /api/locate`

Body `{ "lat": 19.076, "lon": 72.877 }` (the page rounds to 3 decimals, about 110 m; the server rounds again and keeps nothing). Answer `level` is `ward` (with `ward.id` and `ward.name`), `city` (inside the city's `extent_km` but in no ward, or the city has no ward outlines) or `none` (with `nearest.city` and `nearest.distanceKm`). Outlines come from `config/wards/geometry/<city>.json`, made by `node scripts/wards/simplify.mjs <city> <source geojson> --attribution "..." --license "..." --source-url "..."` and copied by `npm run sync`; only Mumbai has one. The script matches outlines to wards by `gid` and refuses a ward without one, a repeated or unknown gid and a count mismatch (`node --test scripts/wards/` checks that). Neighbouring wards keep identical shared boundaries and any stretch that would cross is simplified finer, so outlines neither cross themselves nor overlap. The position is never logged or stored, the answer is never cached, there is no CORS, and the rate limit above applies. The simplified Mumbai outlines agree with the originals for 99.6 % of 200,000 random points over the Mumbai box (the rest are within about 50 m of a ward edge), and none of 600,000 sampled points falls in two wards.

`extent_km` (in `config/cities`) is the radius, from the city's reference point, that holds every official ward outline, rounded up; `node scripts/wards/extent.mjs <lat> <lon> <geojson>` prints it. It is set for the four cities with a ward registry (Singapore 30, New York 32, San Francisco 11, Mumbai 24); other cities use their station radius until they have outlines. The station radius is not used for the four any more: it put Woodlands, Sembawang, Changi, Jurong West, Boon Lay, Choa Chu Kang and Tuas, and Tottenville, outside their city. San Francisco's 11 km comes from the supervisor districts trimmed to land; the untrimmed ones run 66 km out to sea.

## Server-only runtime dependencies

- `@supabase/supabase-js`, `@supabase/ssr`: accounts (sign-in, settings sync, API keys). Used in route handlers only; nothing is added to a page's JavaScript.

### Explicit recorded weather demonstration (#68)

From `web/`, build with `WW_DEMO_MODE=1 npm run build` and start with `WW_DEMO_MODE=1 npm run start`. City weather data use the bundled recorded fixtures and original recording clock even when live snapshot storage is configured; existing recording-date/replay labels remain visible. Missing recorded cities remain unavailable. Read-only live v1 API calls and cron snapshot writes return 503 in this mode rather than serve replay as a live response. Normal deployment must leave this switch unset. This isolates weather-data dependencies; unrelated account, map or analytics features are not guaranteed offline. Use the existing anchor cities for a stage demonstration.
