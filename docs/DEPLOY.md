# Deploying to Vercel

The site is `web/`, deployed as a Vercel project named `weather-warden` at `weather-warden.vercel.app`. A person with access to the GitHub repository and a Vercel account does the steps in "Create the project" once; nothing here needs a token in the repository.

## Create the project

1. Vercel, Add New, Project, import the GitHub repository.
2. Project name `weather-warden` (this gives `weather-warden.vercel.app`).
3. Root Directory `web`. Framework Preset Next.js (`web/vercel.json` sets it). Build and install commands stay at their defaults (`npm ci`, `next build`).
4. Node.js Version 24.x (Project Settings, General). `.nvmrc` is not read by Vercel.
5. Leave "Include source files outside of the Root Directory" off: `web/` reads nothing outside itself.
6. Add the environment variables below, then deploy.

## Environment variables

Names only; the list is `web/.env.example` and `src/lib/data/envExample.test.ts` keeps it in step with the source registry. Set each in Production and Preview. All are used on the server only. The two `NEXT_PUBLIC_SUPABASE_` names are public by design, but no client code reads them.

| Name | Needed for | If missing |
|---|---|---|
| `WW_CONTACT` | User-Agent for the NWS API (New York, San Francisco) | NWS is skipped |
| `OPENAQ_API_KEY` | OpenAQ air quality | OpenAQ is skipped |
| `AIRNOW_API_KEY` | AirNow air quality (US) | AirNow is skipped |
| `DATA_GOV_IN_API_KEY` | CPCB air quality (India). Not needed yet: the source is switched off in `fusion/aq-tiers.ts` | No change |
| `DATA_GOV_SG_API_KEY` | Higher limits for Singapore NEA | NEA runs at the keyless limit |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | API rate limit (both, or neither) | no rate limit |
| `CRON_SECRET` | the hourly snapshot job (also a GitHub Actions secret) | the job answers 401 |
| `NEXT_PUBLIC_SUPABASE_URL` | accounts. Supabase, Project Settings, API, Project URL | accounts answer 503 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | accounts. Same page, anon public key | accounts answer 503 |
| `SUPABASE_SERVICE_ROLE_KEY` | account delete and API keys. Same page, service_role key. Server only | accounts answer 503 |
| `MET_OFFICE_API_KEY` | planned, unused | none |

A skipped source is listed as skipped in every snapshot's provenance; it is never counted as a failure. Never paste a key into an issue, a pull request or chat.

## Hourly snapshot job

`.github/workflows/snapshot.yml` calls `/api/cron/snapshot` once an hour (why: `docs/decisions/SCHEDULER.md`). It needs `CRON_SECRET` with the same value in Vercel (Production) and in the repository (Settings, Secrets and variables, Actions), plus the Upstash pair in Vercel. cron-job.org calls the same route every 30 minutes; a plain call answers 202 and builds after the response, and `?wait=1` (what the workflow uses) returns the result. Run it once by hand (Actions, snapshot, Run workflow) and check that the log lists all 16 cities in `built`.

## Preview deploys on pull requests

With the GitHub integration on, Vercel builds every pull request and comments the preview URL on it. Check the preview before asking for review: the home page, one city page, `/sources` and `/api/v1/cities`. Previews use the Preview variables, so a preview never needs production keys; set the same names with the same or separate keys.

## Analytics

Vercel Web Analytics only. Turn it on in Project Settings, Analytics. The code loads `@vercel/analytics` once the page is idle (`src/app/_ww/AnalyticsLazy.tsx`). No other tracker is allowed: `src/lib/noTrackers.test.ts` fails if a tracking package is added or the content security policy lets the page talk to any host other than the site and `va.vercel-scripts.com`.

## After a deploy

```bash
curl -s https://weather-warden.vercel.app/api/v1/cities | head -c 200
curl -sI https://weather-warden.vercel.app/api/v1/city/singapore | grep -i -E "^(HTTP|cache-control|access-control-allow-origin|ratelimit-policy)"
```

`ratelimit-policy` shows only when both Upstash variables are set. Pages show the recorded sample until the first hourly snapshot is stored.
