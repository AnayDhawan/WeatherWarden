# eval

Offline accuracy harness (P4). Node 24, no additional dependencies. Uses the native Node test runner for this standalone CLI rather than the earlier separate Vitest config suggestion. The site does not import it. First interface for #59, #60 and #61, not a validated accuracy result.

## Run

From `web/`:

    npm run eval:test
    npm run eval -- --city singapore --from 2026-01-01 --to 2026-01-02 --input ../eval/fixtures/singapore-contract.json

The input fixture is deliberately empty and marked synthetic. It produces an unvalidated JSON/CSV example in `eval/output/` (ignored). For research use supply a normalized local historical dataset via `--input`. Dates are UTC, inclusive from and exclusive to. A 30-local-day training window before each issuance day is used. `--seed` defaults to 19 and controls spatial holdout selection. `--out` can redirect results; unqualified data cannot be written into the website tree. No remote data fetch is performed by this first CLI.

## Input and output contract

Dataset schema 1:
- city slug, IANA tz, kind (`fixture` or `observations`), provenance strings.
- rows: stationId (a physical station identifier), issuedAt (forecast decision time), validAt, observedAvailableAt, observedC, forecasts (source, valueC, availableAt). All timestamps canonical UTC with milliseconds. Valid instants and issue times must be UTC hour boundaries; each model forecast must have been available at or before issuance; observations cannot become available before measurement. Temperature Celsius, paired at the same station location and valid instant, QC passed upstream. No time interpolation is silently performed.
- Leads must be exactly 0, 3, 6, 12, 24, 48, 72 hours; one row per station/valid instant/lead. Archived models may not support all. Do not invent issue times or station locations. Source ids follow production (`model:best_match` fallback only, `model:<id>`).
- Normalization, original model run ids/actual availability, distinct physical station identity, QC, altitude/coordinate matching and documented licensing are prerequisites for any qualified dataset. A parsed row alone does not establish them.

JSON schema 1: city, tz, from, toExclusive, seed, inputKind, inputSha256, provenance, status, stationIds, nRows, minimumPairedHours, temporal array per lead, spatial. Each group has methods M0-M4, bySeason, byHour (nonempty strata only). Each score contains status, nRows (input reference rows), nAvailable (method outputs), nFallback (baseline fallback on common rows), nPairs, nHours, metrics (nullable). CSV contains one row per lead and method. See `fixtures/accuracy-example.json` for explicitly unvalidated example. This interface is for early discussion with #50, not a promise of finalized shape. Do not use any fixture as a public accuracy claim.

## Evaluation decisions

Calls the actual production `fuseForecast`. M0 is the baseline; M1 preserves shipping behavior with no learned statistics; M2-M4 receive trailing stats from observations available strictly before the local issuance day. Best match is excluded from all means unless used as fallback. M3/M4 default behavior when no historical statistics exist is inherited. Hourly bias pools lead errors by station-hour first, so repeated forecasts of one reference hour do not inflate the shrinkage count. No method is selected yet. Distinct UTC valid-hour counts and common support across all five methods gate metrics at 200 hours; repeated stations do not inflate hour counts. Persistence uses the last available prior observation (max 24 hours old); hourly climatology is a trailing same-local-hour mean, not a long-term climate normal. Skill always uses common rows, and returns null for zero reference MAE. Hot threshold is rolling station historical p95, not a final city p95. Extreme bias independently needs 200 distinct hours. The spatial split is a seeded single-station holdout when at least four ids occur; physical site deduplication and location/altitude matching must be verified before trusting it (Berlin EDDB and 00427 are potentially the same site). Spatial scores omit held-out persistence, climatology and hot threshold.

All city references in ground-truth.json are deliberately unvalidated. Existing station ids come from tracked config, not an assertion of historical usability. Until reviewed, all metrics remain null even with more than 200 rows. Private synthetic unit tests exercise numerical behavior. No public band, accuracy claim, or shipping method selection is produced. The pre-registered rule in BUILD_PLAN P2-10 stays unchanged; interval calibration requires a separate past-only calibration split and number of pairs per city/lead/season.

## Next

- #61: qualify city/station/licence and historical access, collocation and assimilation independence. Singapore NEA API supports date filters and pagination; licence requires acknowledgement. DWD historical hourly temperature and NOAA station archives are candidate data sources. BoM general copyright defaults to personal/internal use absent a specific permission, not a public redistribution grant. See official source links below.
- #60: import archived model output and actual observations, inspect response timestamps, preserve run/availability evidence. Open-Meteo Historical Forecast is stitched short-lead data, not exact 24/48/72-hour forecasts. Previous Runs gives day offsets; Single Runs supports individual initialization times, subject to model-specific archive coverage and actual run availability. Do not label short-lead data as an exact lead.
- #62: establish city p95 definition on training only, calibrate intervals on separate historical blocks, verify independent test coverage after model selection. No fabricated numbers.
- #65: persist immutable issued predictions before verifying against later observations, coordinated with #63 scheduler.
- Before a gate is ticked: actual paired station data, held-out tests, frozen real fixture evidence, coverage, AQ/condition/WBGT metrics as planned, and full checks.

Sources (accessed 2026-12-30):
- https://open-meteo.com/en/docs/historical-forecast-api
- https://open-meteo.com/en/docs/previous-runs-api
- https://open-meteo.com/en/docs/single-runs-api
- https://data.gov.sg/datasets/d_66b77726bbae1b33f218db60ff5861f0/view
- https://data.gov.sg/open-data-licence
- https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database
- https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/air_temperature/
- https://www.bom.gov.au/copyright

## Forward verification (#65)

`forward.mjs` exposes an offline write-once forecast journal, later matching station observation attachment, and rolling per-city/method/decision-lead summaries. Execution decision for this PR: run manually on a persistent local filesystem only, using a retained journal directory across invocations. Do not run this journal on GitHub Actions or Vercel yet: ephemeral runners and serverless disks cannot retain the journal across independent invocations. The existing hourly snapshot workflow remains unchanged and is not forward verification. A future Actions schedule requires durable append-only storage, reference ingestion, retry/restart tests and maintainer approval; none is enabled here. Capture must precede the forecast valid time, and replay is rejected; outcomes must be matching later QC-passed station observations, never city fusion or models. Conflicting retries cannot overwrite a record; exact retries are idempotent. Qualification is an explicit caller-supplied station registry, and at least 200 distinct valid hours are required for private research metrics. Caller must independently verify provider timestamps, identity, station location and QC. Local disk is not tamper-proof; a production append-only durable store and reference acquisition are still required. Tests use synthetic forecasts and observations and do not establish accuracy.

## Historical source intake (#60/#61)

`historical.ts` parses extracted DWD CDC hourly 2 m air-temperature tables and exact NEA API snapshots, then joins a separately captured, evidence-bearing forecast run by station and valid UTC hour. Unit and QC rules reject bad or missing temperatures. The caller must provide actual observation availability (conservative retrieval time if no release log exists); the join never invents historical availability. Forecast records require run ID, initialization, recorded availability, decision issuance, valid time, and source evidence. No stitched Historical Forecast or Previous Runs offset is treated as an exact issue time. This is an offline ingestion seam, not a network downloader or a claim that Open-Meteo exact historical runs have been acquired. Station location, elevation/grid matching, physical site deduplication and source rights must be confirmed before a city is marked qualified. Actual forecast archives remain outstanding.

Frozen excerpts in `fixtures/historical/` are DWD station 00400 (DWD Climate Data Center, CC BY 4.0, October 1 2025, 10 rows) and Singapore NEA (data.gov.sg Open Data Licence, November 2 2024). Source URLs and original/excerpt SHA-256 hashes are in provenance.json. DWD source and NEA response are real; forecast join contract test uses synthetic examples only. Neither fixture qualifies a public accuracy metric. No source or paid network call is needed for tests.
