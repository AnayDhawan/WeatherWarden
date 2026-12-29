# Scheduler for the hourly snapshot (W2-16, P10-02)

Decided 2026-12-29: GitHub Actions `schedule`, calling a protected route on the site.

## Options

| | GitHub Actions schedule | Vercel cron |
|---|---|---|
| Cost | free for a public repository | free plan runs a cron once a day at most; hourly needs a paid plan (BUILD_PLAN section 4.1) |
| Reliability | can start late, sometimes skipped under load | on time on a paid plan |
| Secrets | one repository secret, `CRON_SECRET` | `CRON_SECRET` in Vercel |
| Visible failure | red workflow run and an email | log line in Vercel |

GitHub turns a scheduled workflow off after 60 days with no repository activity; turn it on again in the Actions tab.

## How it works

- The workflow only calls `/api/cron/snapshot`. The source keys stay in Vercel, so GitHub holds no data key.
- The route builds all 16 cities through the same service, budget guard and circuit breaker as the API.
- Results go to Upstash Redis (already used by the rate limit) and expire after 2 hours.
- Pages and `/api/v1` read the stored snapshot. The API uses it for up to 60 minutes, then builds its own.
- Only city pages whose numbers changed are revalidated.
- A city with no live data is listed in `degraded` and the run stays green. A thrown error, or no city built at all, answers 502, so the run is red.

## Budget

One run costs about 16 x 10.4 = 166 weighted Open-Meteo calls, about 4,000 a day, under the free limit of 10,000.
