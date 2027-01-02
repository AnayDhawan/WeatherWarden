# Data sources: temperature

## Intent

Temperature "now" for each city is the median of the quality-checked stations around it, and a model value only where no station passes. The hourly forecast is the equal-weight mean of the Open-Meteo models. The method is provisional: the accuracy harness decides. Full method card: `docs/methods/temp-now.md`.

`temperature_sources` in each `config/cities/<slug>.yaml` is still a stub (`local: []`, `global: []`, `blend: mean`); the sources per city are set in code (`adapterIdsFor`, below), not in that field.

## Display rule

- A blended value is labelled `blend of N sources`.
- A blended value can show the spread: the lowest to the highest source.
- A blended value is never described as "measured at your ward" unless a source is physically inside that ward.

## Answered questions (W1-19, 2026-12-23)

- One source disagrees badly with the rest: the median (a mean of five moves by a fifth of the bad value, the median does not). Spread over 3 C sets `sources-disagree`.
- How stale may a reading be before it is dropped from "now": 60 minutes, for every source (Decisions, Berlin).
- Which local and global sources does each city use: the table below, "Which sources serve which city".
- What is shown when only one source is available: that source, with `single-station` and "n = 1".
- Why the models are not averaged into "now": a measured and a modelled value are never mixed into one number labelled measured.

## Source registry (P1-02)

Source of truth: `web/src/lib/data/registry/sources.ts` (typed, with a test that fails if licence, attribution, commercialUse or redistribution is missing). This table is a readable copy; if they differ, the file wins. All entries checked 2026-11-26.

| id | what | auth | timestamp | refresh | licence | commercial | redistribute |
|---|---|---|---|---|---|---|---|
| open-meteo-forecast | multi-model forecast (8 models + best_match baseline) | none | temp, wind, code instant; precip, gust, radiation, UV preceding hour | hourly | CC BY 4.0, free tier non-commercial | no (free tier) | yes, with credit |
| open-meteo-aq | CAMS air quality model | none | instant | 3-hourly global, hourly Europe | CC BY 4.0 + CAMS credit | no (free tier) | yes, with credit |
| nea-data-gov-sg | NEA Singapore: temp, RH, wind, rain, PM2.5 by region, WBGT | optional key | instant; rain 5 min total; wind 10 min mean; PM2.5 hourly | 1 to 15 min, PM2.5 hourly | Singapore Open Data Licence v1.0 | yes | yes |
| dwd-poi | DWD Germany: POI hourly + 10-minute temperature | none | instant; precip/gust last hour | hourly, 10 min (both lag 40-100 min) | CC BY 4.0 / GeoNutzV | yes | yes |
| nws-obs | NWS US stations | User-Agent | instant | about hourly | US Government, public domain | yes | yes |
| aviationweather-metar | METAR airports worldwide | none | instant | 30-60 min | US stations: NWS public domain. Other countries: no licence text, see Decisions | unclear | unclear |
| airnow | US EPA AirNow hourly concentrations | key | hour-beginning (to verify with a key) | hourly, 10-30 min late | AirNow Data Use Guidelines | unclear | yes |
| openaq | OpenAQ v3 aggregator | key | instant | hourly | per provider (flags per location) | unclear | unclear |
| cpcb-data-gov-in | India CPCB real-time (switched off) | key | 24 h mean, 8 h for O3 and CO | hourly | GODL-India | yes | yes |
| defra-uk-air | UK-AIR hourly | none | hour-ending (inferred) | hourly | OGL v3.0 | yes | yes |
| met-office-datahub | Met Office Weather DataHub site-specific spot data (planned) | key | instant | hourly | DataHub licence for use in your application, not OGL | yes | unclear |
| bom-au | Australian BoM | n/a | n/a | n/a | BoM copyright | no | no |

`met-office-datahub` is planned, not built: it needs a key to record a real response (BUILD_STATUS, HUMAN tasks). `bom-au` is blocked and never gets an adapter.

## Decisions (W1-25, 2026-12-23)

Written for the owner (Yash) to confirm or flip. Each one says what the evidence was and what the code does now.

### METAR licence (QA3)

What was read, 2026-12-23:

- `https://aviationweather.gov/data/api/` states a rate limit (100 requests a minute, 400 entries a response) and no data licence.
- `https://www.weather.gov/disclaimer`: NWS information "is in the public domain, unless specifically noted otherwise, and may be used without charge for any lawful purpose", provided you do not claim it as your own, imply NOAA or NWS endorsement, or present modified content as official. That covers METARs for US airports.
- METARs for other countries are written by that country's aviation authority and relayed by AWC. The WMO Unified Data Policy (Resolution 1, Cg-Ext(2021)) makes core observational data "free and unrestricted: available for use, re-use and sharing without charge and with no conditions on use", but its Annex 1 points to the WIGOS manual (WMO-No. 1160) for the list, and no page read says a given airport's METAR is on it. So no source states a licence for non-US METARs.

Decision:

- US airports: public domain, commercial use and redistribution allowed, with the credit already in the registry.
- Other airports: the registry stays `unclear` for `commercialUse` and `redistribution`. The site is non-commercial, so showing a derived temperature, wind and dew point with the credit "METAR reports by the national aviation authorities" is kept. We never publish raw METAR text or per-airport METAR values: the snapshot and the API carry only the fused number and the provenance line.
- Before any commercial use, or if raw METAR is ever exposed, ask AWC through the contact form on aviationweather.gov for a written statement and record the answer here. That step needs a person to send it.
- `sources.test.ts` pins the `unclear` values, so flipping them means editing a test and reading this section.

### Open-Meteo cost (QA2)

One city refresh costs about 10.4 weighted calls (8 temperature models 8.0, baseline 1.4, air quality 1.0). The snapshot refreshes every 10 minutes while a city is being viewed, which is 1,498 calls per city per day and about 24,000 a day for 16 cities, against the 10,000 a day free limit (the guard stops at 7,000).

Options weighed:

| Option | 16 cities, busy all day | Fits the guard (7,000/day) | Cost |
|---|---|---|---|
| Customer API | not limited | yes | money, and a licence change; needed anyway if the site ever becomes commercial |
| Fewer models (8 to 4) | about 14,700 at 10 min | no | less accuracy, which is not yet measured |
| Snapshot cache 30 min | about 8,000 | no | station "now" values 3 times older |
| Reuse Open-Meteo results for 45 min, stations still every 10 min | about 5,300 | yes | none found |

Decision: the last row. Open-Meteo returns model output that changes hourly at most (the air quality model every 3 hours), so a second call within 45 minutes returns the same numbers. `createResultCache` in `web/src/lib/data/cache/results.ts` keeps the last good Open-Meteo result per city for 45 minutes (`modelTtlMs` in the snapshot service). Stations (NEA, NWS, DWD, METAR, AirNow and the others) still refresh every 10 minutes. A failed call, and a partial one (one of its two requests failed, marked `partial:`), is never cached, and a clock that moves backwards makes an entry unusable, and the provenance `fetchedAt` stays the time of the real call, so the age of the model data is visible. The reuse time is under the 60 minute stale limit on purpose: when the refresh at the edge fails there is still a last good snapshot to serve. At 60 minutes (the first version of this decision) every city went to "no live data" at that edge.

The new ceiling is 32 refreshes a city a day: about 333 calls a city and about 5,300 for all 16 cities, 53 percent of the free limit and 76 percent of the guard. A cold start of all 16 cities in one minute costs about 166 against 600 a minute, and the busiest hour about 222 against 3,500. `snapshot.test.ts` checks the call counts. If traffic grows, the next levers stay as before: cut the temperature models to 4, then the commercial licence.

### Berlin freshness and the DWD 60 minute rule (QA1)

Measured 2026-12-23 at 08:50 UTC: the newest DWD POI row for Dahlem (10381), Tempelhof (10384) and Berlin Brandenburg (10385) was stamped 08:00 UTC, 50 minutes old, and the file had been replaced only minutes before, so the same files read 40 to 100 minutes old over an hour. The EDDB METAR was stamped 08:20 UTC (30 minutes old) and reads whole degrees: 0 C where DWD stations read -0.3 and -0.5 C.

Decision: keep the 60 minute "now" rule for every source. A temperature that is 70 to 100 minutes old is not "now", and the rule is one number the pages can state. Berlin "now" therefore uses the EDDB METAR (flagged `single-station`, whole degrees) and DWD stations join when their newest row is under 60 minutes old. DWD is still fetched for wind, gusts, precipitation and QC history. The cost is the whole-degree rounding of the METAR (at most 0.5 C). That is accepted for a value that is honest about its age; no accuracy run has compared the two choices yet, so the harness (P4) can overturn this.

To relax it later, pass a per-source `staleAfterMin` to `qcTemperature` in `web/src/lib/data/snapshot/build.ts` and change this section in the same pull request. `snapshot.test.ts` pins the current behaviour: Berlin "now" is never older than 60 minutes.

## Which sources serve which city

`adapterIdsFor(slug)` in `web/src/lib/data/sources/stations.ts` is the table. Open-Meteo forecast and air quality, and OpenAQ (skipped without a key), serve every city. Added per city: Singapore NEA; Berlin DWD and METAR EDDB; New York and San Francisco NWS and AirNow; Mumbai and Delhi also AirNow (the US consulate and embassy monitors, one each; probed live for all 16 cities on 2026-12-23 and only these two answer outside the US, and the same monitor reaching us again through OpenAQ is counted once); Mumbai, Delhi and Bengaluru CPCB and METAR; London Defra and METAR; the rest METAR. METAR is left out where NWS serves the same airport reports or NEA serves dense stations, so a site is never counted twice. Sydney and Melbourne use models plus METAR only (BoM is blocked). Rio de Janeiro: SBGL and SBRJ METAR. McMurdo Station: NZCM METAR (Williams Field) only.

## Reference stations (W1-15)

`config/stations/<city>.yaml` lists, for the four anchor cities, every station an adapter may read, with `type`, `elev_m`, `centre_km` (distance from the city reference point in `config/cities`) and where and when it was checked. A test (`web/src/lib/data/stations.test.ts`) fails if a station an adapter reads is missing from the file, if `centre_km` is not the real distance, or if a source URL or date is missing.

Types are only `airport` (the official record says so) or `unclassified`. Nothing is called urban or rural without a source for it. Airport against urban-core bias is not asserted anywhere: the harness (P4) measures it per station.

| City | Stations | Sources | Notes |
|---|---|---|---|
| Singapore | 16 | NEA (data.gov.sg) | no heights published; no type given by NEA |
| Berlin | 5 DWD + EDDB | DWD 10-minute and POI, METAR | Brandenburg (DWD 00427) and EDDB are the same site, under 0.1 km apart, and count once; Tegel is read but delivers nothing and is not listed |
| New York City | 5 | NWS (KNYC Central Park, KLGA, KJFK, KEWR, KTEB) | KNYC is the only non-airport; KTEB was read by the adapter but missing from the file |
| Mumbai | 3 | METAR | the open one, below |

### Mumbai

No free, licensed Indian station feed is confirmed (BUILD_PLAN section 9: IMD against others). Searching aviationweather.gov within 55 km of the city on 2026-12-23 found three airports that report METAR now (the adapter used only the first):

| ICAO | Name | Height | From the centre | Type |
|---|---|---|---|---|
| VABB | Mumbai/Shivaji Intl | 14 m | 3.9 km | airport |
| VAJJ | Mumbai/Juhu Arpt | 1 m | 5.8 km | airport |
| VANM | Navi Mumbai Intl | 56 m | 21.6 km | airport |

Measured, not assumed: on 2026-12-23 at 09:00 UTC they read 31, 29 and 33 C, a 4 C spread inside one metro area, and in the recording of 2026-11-26 (14:00 UTC) VABB read 30 and VANM 27. So the number for Mumbai depends on which airports are fresh. At the recording time Juhu's newest report was 1 h 45 min old and the 60 minute rule dropped it, leaving a median of two (VABB, VANM). Mumbai "now" is therefore always an airport reading; there is no urban-core station to compare with, and the harness has nothing to measure airport bias against until one exists. Open for a person: a licensed Mumbai urban-core feed (IMD or a municipal network).

## Timestamp convention (P1-07)

`Observation.validAt` is the END of the averaging window, UTC; window start = validAt - windowMin. Source stamps are converted in `web/src/lib/data/time.ts` and nowhere else: NEA and NWS carry `+08:00`/`+00:00` offsets, DWD is UTC in `dd.mm.yy HH:MM` or `yyyymmddHHMM`, CPCB is IST wall time (converted with the zone rules), AirNow is hour-beginning UTC (moved +60 min), Open-Meteo is unix seconds. DST edge cases (ambiguous and nonexistent local times) are tested for New York and Berlin.

## Request costs and budgets (P1-05)

- Open-Meteo cost per request = max(1, variables / 10, days / 14) x models x locations (response header `X-RateLimit-Cost`; 13 variables x 4 models = 5.2). One snapshot refresh: 8 models x temperature (cost 8) + best_match x 14 variables over 4 days (cost 1.4) + air quality 7 variables (cost 1.0) = about 10.4 per city. Free tier is under 10,000/day, 5,000/h, 600/min per IP, and shared hosts can be limited earlier. At a 10 min cache that would be about 1,500 per city per day, so all 16 cities visited all day would not fit; the budget guard (70 % soft limit) refuses calls and the snapshot degrades to the last good one. Decided 2026-12-23 (see Decisions): Open-Meteo results are reused for 45 min, which brings 16 busy cities to about 5,300 a day.
- data.gov.sg real-time: 6 calls per 10 s without a key, 12 with a dev key, 30 with a prod key. One Singapore refresh makes 7 to 8 calls, spaced 1.8 s without a key (about 14 s), 0.9 s with one.
- OpenAQ free: 60/min, 2,000/h. One refresh: 1 locations call + up to 6 latest calls.
- UK-AIR: one refresh downloads about 0.5 MB (4 list calls) + 1 POST.
- Circuit breaker per source: 3 consecutive failures open it for 5 min, doubling on a failed probe up to 30 min.

## Stale rules (W1-23)

- A snapshot is fresh for 10 minutes. After that the last good one is served at once while a new one is built in the background (stale-while-revalidate), for as long as the OLDEST data inside it is at most 60 minutes old. Then the answer is "no live data" (503 from the API) with the list of sources tried. No number is sent.
- "Oldest data" matters because Open-Meteo results are reused for 45 minutes (see Decisions): a snapshot rebuilt from a 40 minute old Open-Meteo result is not 0 minutes old, and stops being served 20 minutes later.
- A source that fails is dropped and named in provenance. Stations down with the weather model up: "now" is the model and says `modelled`. Weather model down: no snapshot, because sun times and the weather code come from it.
- Air quality is separate: model down gives `none`, stations down gives a `modelled` index with `stationsUsed` 0, both down gives `none`. Weather is never held back by air quality.
- Clock skew: a station value stamped in the future is rejected (`qc:future`), an old one is stale after 60 minutes, so a server clock that is hours off turns "now" into a flagged model value, never into an old or future observation passed off as current. A clock that moves backwards makes cached entries unusable, not fresh.
- Tests: `web/src/lib/data/snapshot/fallback.test.ts` (each rule above, all four anchor cities with every source down) and `web/src/lib/data/cache/cache.test.ts`.

## Data lags that matter for "now" temperature

Measured 2026-11-26. DWD POI newest row is the last full hour, available about 40 min later (40 to 100 min old). DWD 10-minute newest row was 55 to 67 min old. Both exceed the 60 min freshness rule of BUILD_PLAN P2-02, so Berlin "now" leans on the EDDB METAR (20 to 40 min old, whole degrees); see Decisions above. NWS about 10 to 60 min, NEA about 1 to 6 min, UK-AIR hourly values appear within about 1 h.

## Verification log

Each `[VERIFY]` from BUILD_PLAN is resolved here against the official source, with the date. Format: date | item | result | source URL.

- 2026-11-26 | WMO weather codes emitted by Open-Meteo (P6-01) | 0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,97,99. The plan's list omitted 97 (Heavy thunderstorm); added. 96 and 99 appear only for models with an explicit hail forecast (DWD ICON, UKMO); other models report 95 and 97. Table in `web/src/lib/data/wmo.ts`. | https://open-meteo.com/en/docs

### A-temp verification entries (P2), 2026-11-26

- 2026-11-26 | Liljegren WBGT method and constants (P2-07) | Ported by hand from the public ECMWF thermofeel `liljegren.py` (Apache-2.0, itself from Liljegren's reference C code and Kong and Huber 2022). No downloaded code was executed. Verified against 50 expected values copied from thermofeel's test suite (`tests/thermofeel_testcases.csv` + `wbgt_liljegren.csv`): max difference under 0.001 K. Fixture: `web/src/lib/heat/__fixtures__/thermofeel-reference.json`. OSHA's calculator page returned HTTP 403 to automated fetch, so no OSHA numbers are used. Shade WBGT = 0.7 Tnw + 0.3 Tg with solar set to 0 (ISO 7243 no-solar-load form), sun WBGT = 0.7 Tnw + 0.2 Tg + 0.1 Ta. | https://doi.org/10.1080/15459620802310770 , https://github.com/ecmwf/thermofeel
- 2026-11-26 | Feels-like (P2-07 support) | NWS heat index (Rothfusz with NWS adjustments) and NWS/Environment Canada wind chill, checked against thermofeel's expected values (50 cases each, under 0.001 K). Wind chill applied for T <= 10 C and V >= 4.8 km/h. | https://www.wpc.ncep.noaa.gov/html/heatindex_equation.shtml , https://www.weather.gov/safety/cold-wind-chill-chart
- 2026-11-26 | WBGT heat-stress bands | OPEN then. Resolved for Singapore 2026-12-23 (W1-16): the NEA advisory PDF now reads as text: Low below 31, Moderate 31 to below 33, High 33 and above. Wired for Singapore only. NIOSH 2016 equations recorded (not a band scheme). ACGIH TLV and ISO 7243 are not public and not transcribed. Full record: `docs/verdict-sources.md`. | https://www.weather.gov.sg/wp-content/uploads/2026/06/Manage-HeatStress-Eng_updated.pdf
- 2026-11-26 | Rain intensity bands for `deriveCondition` | AMS Glossary of Meteorology: light < 2.5 mm/h, moderate 2.5-7.6, heavy > 7.6. Recalled, not re-fetched this session: marked [VERIFY] against https://glossary.ametsoc.org/wiki/Rain | https://glossary.ametsoc.org/wiki/Rain
- 2026-11-26 | Reference station metadata (P2-01) | NYC: NWS `api.weather.gov/stations/{KNYC,KLGA,KJFK,KEWR}` (name, lat/lon, elevation). Berlin: DWD hourly air_temperature station list (5 Berlin stations). Singapore: data.gov.sg v2 air-temperature station list (16 stations, no elevation published). Mumbai: only ICAO VABB from aviationweather.gov station info, not usable until the METAR adapter licence check. Files: `config/stations/<slug>.yaml`. | see `from:` field per entry
- 2026-11-26 | Standard-atmosphere lapse rate 6.5 K/km | Used as the default for P2-03 as the ICAO standard tropospheric rate (from general knowledge, [VERIFY] source URL not fetched). | -
- 2026-11-26 | US AQI breakpoints (P3-02) | PM2.5 (2024): 0-9.0, 9.1-35.4, 35.5-55.4, 55.5-125.4, 125.5-225.4, 225.5+; Hazardous upper bound 325.4 ug/m3 = AQI 500 (confirmed, so the plan's [VERIFY] is resolved). PM10 0-54 ... 425-604; CO 0-4.4 ... 30.5-50.4 ppm; SO2 0-35 ... 605-1004 ppb; NO2 0-53 ... 1250-2049 ppb; O3 8 h and 1 h tables. Truncation: PM2.5 0.1, PM10 1, O3 0.001 ppm, CO 0.1 ppm, SO2 and NO2 1 ppb. Above 500: extend the last segment (footnote 4). Table in `web/src/lib/aqi/tables/us-aqi-2024-05.json`. | https://document.airnow.gov/technical-assistance-document-for-the-reporting-of-daily-air-quailty.pdf (EPA-403/B-26-003, May 2026)
- 2026-11-26 | US AQI worked-example discrepancy | The TAD prints 148 for 1 h O3 0.162 ppm; Equation 1 gives 147.49 (147). Implementation follows the equation. | same TAD
- 2026-11-26 | NowCast (P3-03) | Validity: 2 of the last 3 hours must be valid. Weight floor 0.5. Raw NowCast not truncated; AQI input truncated to 0.1 (PM2.5) or 1 (PM10). Worked example from AirNow: 28.409801, truncated 28.4, AQI 87 (reproduced in tests; the missing hour is dropped from both sums). EPA TAD and AirNow agree, so the plan's note that secondary sources differ on validity is resolved. | https://forum.airnowtech.org/t/the-nowcast-for-ozone-and-pm/172 and the TAD
- 2026-11-26 | Gas unit reference (P3-07) | EPA reference conditions are 25 C and 760 mm Hg (101.325 kPa), stated in 40 CFR Part 50 Appendix A-2; cross-check: 0.053 ppm NO2 = 100 ug/m3 (50.11(c)). EU (20 C) and India (25 C) references are NOT verified; code marks them `verified: false`. | https://www.ecfr.gov/current/title-40/part-50
- 2026-11-26 | CPCB NAQI breakpoints (P3-04) | PM10 50/100/250/350/430, PM2.5 30/60/90/120/250, NO2 40/80/180/280/400, O3 8 h 50/100/168/208/748, CO 8 h 1/2/10/17/34 mg/m3, SO2 40/80/380/800/1600, AQI limits 50/100/200/300/400. Minimum 3 pollutants incl. PM2.5 or PM10; 16 h data for a 24 h sub-index. Examples 45 -> 75 and 150 -> 323 confirmed. Severe-band formula above the last limit: NOT FOUND in any source read, still [VERIFY]. CPCB's own site failed TLS verification (untrusted root); not bypassed. | https://pib.gov.in/newsite/PrintRelease.aspx?relid=110654 ; https://ies.gov.in/arthapedia/concept/national-air-quality-index
- 2026-12-23 | CPCB NAQI primary report (W1-17) | Read the CPCB report CUPS/82/2014-15 (Internet Archive copy). Table 3.11 matches our table; the formula and BLO convention match the code; 3 pollutants and 16 hours confirmed. No formula for the Severe band exists in it (closed as "none published"). Rounding rule is not stated (still nearest integer, unconfirmed). Details: `docs/methods/aqi-cpcb.md`. | https://app.cpcbccr.com/ccr_docs/FINAL-REPORT_AQI_.pdf
- 2026-11-26 | CPCB rounding rule | Not stated in any source read. Implementation rounds the sub-index to the nearest integer (fits 323.08 -> 323). The IES text says PM2.5 31 -> 51 while the published formula gives 51.67; we use the formula. Still [VERIFY] against CPCB's calculator sheet. | same
- 2026-11-26 | EAQI bands (P3-04) | Final bands, hourly ug/m3, ETC HE Report 2024/17 Table 5.2: PM2.5 0-5, 6-15, 16-50, 51-90, 91-140, >140; PM10 0-15, 16-45, 46-120, 121-195, 196-270, >270; O3 0-60, 61-100, 101-120, 121-160, 161-180, >180; NO2 0-10, 11-25, 26-60, 61-100, 101-150, >150; SO2 0-20, 21-40, 41-125, 126-190, 191-275, >275. Read from the report PDF on Zenodo because airindex.eea.europa.eu returned 502 and eionet.europa.eu timed out; re-check the EEA live page when reachable. Table 6.1 health messages are ambiguous in the PDF text, so health text is link-only. | https://zenodo.org/records/15781195
- 2026-11-26 | UK DAQI (P3-04) | Indices 1-10, bands Low 1-3, Moderate 4-6, High 7-9, Very High 10. PM2.5 24 h lower limits 0,12,24,36,42,48,54,59,65,71; PM10 24 h 0,17,34,51,59,67,76,84,92,101; O3 running 8 h 0,34,67,101,121,141,161,188,214,241; NO2 1 h 0,68,135,201,268,335,401,468,535,601; SO2 15 min 0,89,178,267,355,444,533,711,888,1065. | https://uk-air.defra.gov.uk/air-pollution/daqi?view=more-info (OGL v3.0)
- 2026-11-26 | Singapore PSI (P3-04) | Category bands (0-100, 101-200, 201-300, >300) and 1 h PM2.5 bands (0-55, 56-150, 151-250, >250) verified from the NEA poster. Sub-index breakpoints: RESOLVED 2026-12-23 (W1-17) from NEA "Computation of the PSI" (March 2014): tables/sg-psi-breakpoints.json, calculator in psi.ts, worked example 40 ug/m3 PM2.5 = 83 reproduced. NO2 is reported only from 1 h 1130 ug/m3. | https://www.haze.gov.sg/resources/pollutant-concentrations , http://www.haze.gov.sg/docs/default-source/faq/computation-of-the-pollutant-standards-index-%28psi%29.pdf
- 2026-11-26 | Queensland categories (P3-04) | Five categories with PM2.5, PM10, O3, NO2, CO, SO2 ranges (`au-qld-categories.json`). Page typo "0.0.75" read as 0.075. NSW read 2026-12-23 (`au-nsw-categories.json`, NSW uses different numbers and the opposite edge rule). Victoria: not found, EPA Victoria page gave no table; still [VERIFY]. | https://www.qld.gov.au/environment/management/monitoring/air/air-monitoring/air-quality-categories
### A-adapters verification entries (P1), 2026-11-26

- 2026-11-26 | City reference points and elevations (P1-01) | lat/lon from Open-Meteo geocoding (GeoNames, population-ranked city entry): Mumbai 19.07283,72.88261 (8 m); Delhi 28.65195,77.23149 (227 m, used for Delhi NCR); Bengaluru 12.97194,77.59369 (920 m); Singapore 1.28967,103.85007 (23 m); Dubai 25.07725,55.30927 (24 m); Nairobi -1.28333,36.81667 (1684 m); New York 40.71427,-74.00597 (10 m); London 51.50853,-0.12574 (25 m); Paris 48.85341,2.3488 (42 m); San Francisco 37.77493,-122.41942 (16 m); Sydney -33.86785,151.20732 (58 m); Melbourne -37.814,144.96332 (25 m); Brisbane -27.46794,153.02809 (27 m); Stockholm 59.32938,18.06871 (17 m); Berlin 52.52437,13.41053 (74 m). Cross-check: Open-Meteo elevation API (DEM) gives 8, 231, 918, 15, 27, 1677, 51, 23, 43, 18, 51, 19, 27, 24, 46 m in the same order, stored as `elevation_dem_m`. Largest disagreements: New York (10 vs 51, the DEM includes buildings), Berlin (74 vs 46), Singapore (23 vs 15). The BUILD_PLAN guesses were off for Nairobi (about 1,800 m, real 1,684) and fine for Bengaluru (about 900, real 920). `elevation_m` (GeoNames) is what is passed to Open-Meteo `elevation=`. | https://open-meteo.com/en/docs/geocoding-api , https://open-meteo.com/en/docs/elevation-api
- 2026-11-26 | Open-Meteo call weighting (P1-05) | Resolved from the live `X-RateLimit-Cost` header: cost = max(1, variables/10, days/14) x models. 13 variables x 4 models returned 5.2; 1 variable, 1 model 1.0. Pricing page: more than 10 variables or more than 2 weeks counts as multiple calls, fractional. Terms: free API under 10,000/day, 5,000/h, 600/min, per IP; Vercel-like shared hosts may be limited earlier. | https://open-meteo.com/en/pricing , https://open-meteo.com/en/terms
- 2026-11-26 | Open-Meteo hourly timestamp semantics | Instant: temperature, humidity, dew point, wind speed and direction, pressure, cloud cover, weather code, is_day. Preceding hour (stamp = window end): precipitation (sum), wind gusts (max), shortwave radiation, UV index (mean). `timeformat=unixtime` makes every stamp an exact instant; with a city `timezone` the hourly rows sit on local-hour boundaries (India lands on :30 UTC). | https://open-meteo.com/en/docs
- 2026-11-26 | Open-Meteo model ids (P2 candidates) | Accepted by the API and returning data for Berlin: best_match, ecmwf_ifs025, ecmwf_ifs, ecmwf_aifs025_single, gfs_seamless, gfs_global, icon_seamless, icon_global, meteofrance_seamless, ukmo_seamless, jma_seamless, gem_seamless, metno_seamless, knmi_seamless, dmi_seamless, cma_grapes_global, bom_access_global. gfs_hrrr: "No data is available for this location" (US only). best_match returned the same temperatures as icon_seamless for Berlin, so it is a duplicate, not an independent member. Shipping set: ecmwf_ifs025, gfs_seamless, icon_seamless, meteofrance_seamless, ukmo_seamless, jma_seamless, gem_seamless, metno_seamless. | live API probe
- 2026-11-26 | data.gov.sg real-time API (P1-04) | Endpoints `https://api-open.data.gov.sg/v2/real-time/api/{air-temperature, relative-humidity, wind-speed (knots, 10 min mean), wind-direction, rainfall (5 min total, mm), pm25 (hourly by region, `?date=YYYY-MM-DD` returns the whole day newest first), weather?api=wbgt (15 min station WBGT)}`. Keyless works; limit 6 calls per 10 s (429 beyond). Licence and attribution text from the Singapore Open Data Licence page. PM2.5 stamp semantics (start or end of NEA's hour) unverified. | https://guide.data.gov.sg/developer-guide/api-overview/api-rate-limits , https://data.gov.sg/open-data-licence
- 2026-11-26 | DWD station catalogues (P1-04) | MOSMIX catalogue prints coordinates as degrees.minutes (52.28 = 52 deg 28 min). The 10-minute station list (`zehn_now_tu_Beschreibung_Stationen.txt`) prints decimal degrees: Berlin-Buch 00400, Berlin-Marzahn 00420, Berlin Brandenburg 00427, Berlin-Tempelhof 00433. POI feed: `weather/weather_reports/poi/<WMO id>-BEOB.csv`, Berlin ids 10381 Dahlem, 10384 Tempelhof, 10385 BER live; 10382 Tegel has only '---'. Update timing measured: POI row for hour H appears about 40 min after H; 10-minute file Last-Modified at :50 but newest row 55-67 min old. | https://opendata.dwd.de/weather/weather_reports/poi/ , https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/10_minutes/air_temperature/now/
- 2026-11-26 | NWS API (P1-04) | `GET /stations/{id}/observations/latest` with a User-Agent works without a key. `/points/{lat},{lon}` answered 301 for 5-decimal coordinates. Observation geometry is rounded to 2 decimals, the station list has more precision. KNYC returned windSpeed null (qualityControl Z) with windGust set. Units: wmoUnit:degC, km_h-1, Pa, percent, mm. Stations KNYC, KLGA, KJFK, KEWR, KTEB (New York) and KSFO, KOAK, KHAF (San Francisco) all answered 200. | https://www.weather.gov/documentation/services-web-api
- 2026-11-26 | AviationWeather METAR (P1-04) | `https://aviationweather.gov/api/data/metar?ids=...&format=json&hours=3`, 100 requests/min, custom User-Agent requested, max 400 entries. Returned reports for all 22 ICAO ids tried (VABB VIDP VOBL WSSS OMDB HKJK KJFK KLGA KEWR EGLL EGLC LFPG LFPO LFPB KSFO KOAK YSSY YMML YBBN ESSA ESSB EDDB). The page states no data licence: recorded as `unclear`. | https://aviationweather.gov/data/api/
- 2026-11-26 | OpenAQ v3 (P1-04) | Endpoints and schemas read from the public OpenAPI file: /v3/locations (coordinates, radius, monitor, parameters_id, limit), /v3/locations/{id}/latest (results with datetime.utc, value, sensorsId, locationsId), licence flags on each location (commercialUseAllowed, redistributionAllowed). Rate limit 60/min and 2,000/h from the plan's registry. Adapter written to that schema, tested on a synthetic-from-docs fixture; no live call (no key). | https://api.openaq.org/openapi.json
- 2026-11-26 | AirNow (P1-04) | FAQ read: per-key hourly limits, hourly observations available 10-30 min past the hour, data are preliminary and not for regulatory use. The `aq/data` web-service page requires login, so request and response field names are from the public description and need a live check with a key. Hour-beginning stamp is the documented AirNow convention but unconfirmed here. | https://docs.airnowapi.org/faq
- 2026-12-23 | AirNow and OpenAQ live check (W1-24, keys supplied by the owner) | First real calls, recorded as `web/src/lib/data/sources/__fixtures__/live-keyed/` and pinned by `live-keyed.test.ts`. AirNow: field names confirmed; hour-beginning confirmed, and the hour in progress is a carried-forward copy of the previous hour (15 of 16 stations at 17:35 UTC), now dropped. Newest finished hour was 10 to 35 minutes old, as the FAQ says. OpenAQ: field names confirmed, licences null for 38 of 39 Mumbai locations, 1 of 39 monitors reporting within 3 h (CPCB stations 6.3 to 6.6 h late, others silent for months or years), so silent locations are skipped. data.gov.sg: the key header is accepted (200), but invalid keys also get 200, so acceptance cannot be told from the response. data.gov.in (CPCB): not checked, no key yet; an invalid key answers "Key not authorised" and the resource id is live. | https://docs.airnowapi.org/faq , https://docs.openaq.org/
- 2026-11-26 | CPCB via data.gov.in (P1-04) | Resource id 3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69, record fields station, city, last_update (dd-mm-yyyy HH:MM:SS IST), latitude, longitude, pollutant_id, min_value, max_value, avg_value. NOT verified live (no key); adapter and fixture are synthetic-from-docs. Whether avg_value is a 1 h or a 24 h average is open. | https://data.gov.in
- 2026-11-26 | Defra UK-AIR (P1-04) | 52North SOS timeseries API at `https://uk-air.defra.gov.uk/sos-ukair/api/v1`, keyless. Pollutant `phenomenon` ids: 6001 PM2.5, 5 PM10, 8 NO2, 7 O3. The `near` parameter is ignored (all UK stations returned), station coordinates are [lat, lon], 37 of 182 PM2.5 timeseries have no position. POST `/timeseries/getData` with `{timeseries:[ids], timespan:"PT24H/<end>"}` returns hourly values with epoch-ms stamps. Hour-ending inferred from publication timing. | https://uk-air.defra.gov.uk/sos-ukair/api/v1/
- 2026-11-26 | Met Office DataPoint | Superseded, see the 2026-12-23 entries below.
- 2026-12-23 | Met Office product (W1-27) | Weather DataHub replaces DataPoint. The product for London is site-specific spot data (hourly 2 days, 3-hourly and daily 7 days, updated hourly, nearest of 45,000 sites). Free plan exists; quota is per day (FAQ example: 10,000 a month = 360 a day, reset 00:00 UTC, one location per call); the exact free quota is on the pricing page behind sign-in. The licence is the DataHub one (perpetual, worldwide, non-exclusive, non-transferable, for use in your application, commercial use yes), NOT the Open Government Licence as the plan assumed. Attribution text: "Powered by Met Office data". No adapter and no fixture: a key is needed to see a real response. An unkeyed call to `https://data.hub.api.metoffice.gov.uk/sitespecific/v0/point/hourly` answers 401, so the host and path exist. | https://datahub.metoffice.gov.uk/support/faqs
- 2026-12-23 | Defra UK-AIR recheck (W1-27) | Live, keyless, London: the four list calls answered 200 (PM2.5 184 timeseries, 145 with a position, 12 within 25 km of the centre; PM10 13, NO2 12, O3 8). `getData` still returns epoch-ms stamps. Hour-ending holds: at 08:55Z the newest value was stamped 08:00Z, which an hour-beginning stamp could not be yet. NEW FINDING: missing values are `-99` (Marylebone Road PM10 is all -99); the adapter read them as concentrations. It now skips them and says how many in the provenance note. Fixtures were not re-recorded (a re-record replaces every anchor city and moves the shared recording time); the existing London fixtures match the live shape. | https://uk-air.defra.gov.uk/sos-ukair/api/v1/
- 2026-12-23 | Aggregators for India air quality (WAQI and IQAir), terms read at the owner's request | WAQI / aqicn.org (https://aqicn.org/api/tos/): free with a key, 1,000 requests a minute; data "can not be sold or included in sold packages", "can not be used in paid applications or services", "can not be redistributed as cached or archived data"; attribution to the World Air Quality Index Project and the originating EPA is mandatory; public use by a for-profit needs explicit agreement and by a non-profit needs prior notification by email. The page is dated 2019. Verdict: NOT used. This project caches every snapshot (10 minutes server side and at the CDN), serves the numbers again through its public API and keeps recorded fixtures, which is what the cached-or-archived clause forbids, and the email step is the owner's to take. IQAir AirVisual (https://api-docs.iqair.com/): the free Community plan is 5 calls a minute, 500 a day, and gives city level overall AQI and weather only; station data and pollutant concentrations need a paid plan. Verdict: NOT used. The rule is that an index is never shown without the concentration behind it. IQAir's terms pages returned HTTP 429 to automated access, so its licence text was not read. Both stay `enabled: false` in `aq-tiers.ts`. India stays on AirNow (Mumbai and Delhi), OpenAQ (CPCB stations, about 6 hours late) and the CAMS model; the CPCB feed through data.gov.in remains the way to add real stations. | https://aqicn.org/api/tos/ , https://api-docs.iqair.com/
### A-aqi verification entries (P3), continued

- 2026-11-26 | AQ health text (P3-08) | CPCB per-band impact wording quoted unchanged from the sources above. US, EAQI, DAQI, PSI: link only, no text written (`web/src/lib/aqi/health.ts`). | see health.ts
- 2026-11-28 | Roster change: Brisbane out, Rio de Janeiro and McMurdo Station in (owner) | lat/lon/elevation from Open-Meteo geocoding (GeoNames): Rio de Janeiro -22.90642,-43.18223 (12 m, America/Sao_Paulo); McMurdo Station -77.84114,166.75272 (10 m, Antarctica/McMurdo, country code AQ). `elevation_dem_m` not stored: the Open-Meteo elevation API could not be reached (robots/proxy). METAR via aviationweather.gov, live 2026-11-28: SBGL, SBRJ (Rio), NZCM (McMurdo/Williams Field). NZWD last reported 2026-11-27 (special report only), NZIR returned nothing. The 2026-11-26 Brisbane row above is history: Brisbane is no longer a city. | https://open-meteo.com/en/docs/geocoding-api , https://aviationweather.gov/data/api/

## National sources: Australia, Sweden, India (W2-22, 2026-12-29)

| Country | Source | Result |
|---|---|---|
| Sweden | SMHI open data, station observations | **Used.** CC BY 4.0, "Source: SMHI" and a note that the data is modified. Terms (Swedish): https://www.smhi.se/data/om-smhis-data/villkor-for-anvandning |
| Australia | Bureau of Meteorology | **Not used.** The terms pages refuse automated reading (HTTP 403, 2026-12-29). The reading of 2026-11-25 stands: default terms limit supplying material to others, and real-time products are a paid service. Sydney and Melbourne keep Open-Meteo and METAR. A person still has to read https://www.bom.gov.au/copyright in a browser to confirm, or ask BoM. |
| India | CPCB via data.gov.in (air quality) | **Not used in readings.** Switched off in `fusion/aq-tiers.ts`: the values are 24 h and 8 h means, not current readings (see the section above). The adapter and a recorded test stay. GODL-India. |
| India | IMD (temperature) | **No usable IMD source.** https://api.imd.gov.in is an account-based gateway whose documentation and registration links answered 404, and no reuse terms were found (2026-12-29). Indian cities use METAR and Open-Meteo. |


## Dubai, Nairobi, Rio de Janeiro, McMurdo (W2-23, 2026-12-29)

No national source is used for these four. Temperature and wind come from airport METAR (OMDB, HKJK, SBGL and SBRJ, NZCM) and Open-Meteo; air quality from OpenAQ where a fresh station exists, else the CAMS model.

| City | National service | Why it is not used |
|---|---|---|
| Dubai | NCM | no open API found (BUILD_PLAN section 6) |
| Nairobi | Kenya Meteorological Department | no open API with reuse terms found; not checked further |
| Rio de Janeiro | INMET | terms not checked; not used until they are |
| McMurdo | US Antarctic Program, AMRC | terms not checked; not used until they are |

## CPCB via data.gov.in sends index scores (checked 2026-12-29, W1-24)

`avg_value` in resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` is the pollutant's NAQI sub-index, not a concentration. Mumbai CO read 6 to 52,
which is impossible in mg/m3. PM2.5 at the same hour, against OpenAQ station readings:

| Station | data.gov.in `avg_value` | Converted back with the CPCB table | OpenAQ, one hour, ug/m3 |
|---|---|---|---|
| Kherwadi_Bandra East | 220 | 96 | 94 |
| Ghatkopar | 126 | 68 | 63 |

The adapter converts scores back (24 h means, 8 h for O3 and CO; scores above 400 are dropped). The source is switched off in the current
blend (`fusion/aq-tiers.ts`): long means are not current readings. OpenAQ carries CPCB stations with hourly concentrations, sometimes late.

## data.gov.sg with a key (checked 2026-12-30, W1-24)

All NEA calls answered with `DATA_GOV_SG_API_KEY` sent as `x-api-key`; field names and `+08:00` stamps match the adapter. Recorded in
`__fixtures__/live-nea/` and replayed by `live-nea.test.ts`.
