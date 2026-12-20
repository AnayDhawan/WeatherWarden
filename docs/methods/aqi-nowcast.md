# Method card: NowCast (PM2.5 and PM10)

- Code: `web/src/lib/aqi/nowcast.ts`. Source: EPA TAD "How the NowCast is calculated"; AirNow forum post "The NowCast for PM2.5 and PM10" (worked example). Read 2026-11-26.
- Input: 12 hourly values, newest first. Weight w = 1 - (max - min) / max, floored at 0.5. NowCast = sum(c_i w^i) / sum(w^i) over the valid hours. A missing hour drops out of both sums.
- Validity: 2 of the most recent 3 hours must be valid (TAD and forum post). Otherwise no NowCast and no index (flag `nowcast-invalid:<pollutant>`).
- Truncation: the raw NowCast is untouched; the AQI input is truncated to 0.1 (PM2.5) or 1 (PM10).
- Check: the forum example [21, missing, 35, 49.2, 48.6, 53.7, 66.2, 69.2, 64.9, 50, 43, 34.9] gives 28.4098, truncated 28.4, AQI 87. This is a unit test, plus an independent hand calculation.
- Edge: max = 0 gives w = 1 (flat series), documented here, not in the TAD.
