# Retrospective fixed-offset forecast experiment (#59, #60, #61)

**Research only; no shipping method switch or public accuracy claim.** The 2026-12-31 experiment used the actual existing `fuseForecast` M0–M4 and 29 DWD station locations across Berlin, Hamburg and Munich. The protocol is in `PROTOCOL.md`, exact retrieval URLs and hash manifests in this directory, and unrounded aggregate output in `results.json`. Each station has 4,344 valid hours in the requested period; some hourly observations are absent after QC. The 252,644 held-out station-hour/offset pairs are not independent replicates: only 2,184 distinct UTC hours per city/offset, with spatial and serial correlation. Do not treat pair count as statistical degrees of freedom.

## Sources and qualification

- DWD Climate Data Center, hourly air temperature TT_TU (°C), recent archives (not fully operationally quality-controlled). QN_9 filtered using the research protocol, physical locations checked for changes over the entire period, co-located sites within 300 m collapsed. DWD CDC data are licensed CC BY 4.0 (May 2024). See [format](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/air_temperature/DESCRIPTION_obsgermany_climate_hourly_air_temperature_en.pdf), [terms](https://opendata.dwd.de/climate_environment/CDC/Terms_of_use.pdf). This is an observed reference, not independent proof against model assimilation; historical publication times and assimilation exclusion are not established. Do not qualify for the public accuracy gate.
- Forecast data: Open-Meteo [Previous Runs](https://open-meteo.com/en/docs/previous-runs-api), CC BY 4.0 [license](https://open-meteo.com/en/license), free API used only for noncommercial evaluation under [terms](https://open-meteo.com/en/terms). Derived data transformed by matching UTC valid hour and computing metrics. Offset series do not identify exact run publication times. Day 0 is stitched, not a 0-hour issuance. The additional historical stitched forecast sample was acquired but not scored. Models: best_match baseline, ECMWF IFS 0.25°, GFS Seamless, ICON Seamless. These are not independent model draws; best_match may overlap its constituent models. M1 excludes best_match and uses only three of the production models.

## Reproduction

Use Node version matching the repo and Python 3 with numpy and pandas. Place the original archive bytes named by the two manifests in `eval/research/offset/raw/`. The public endpoints are mutable; re-fetching may return a revised archive or even a different JSON serialization, so a mismatch must not be silently accepted. The exact raw archive set is available separately from the contributor. `prepare.py` checks hashes, geolocation, UTC hour grid and units; there is no fabricated issuance timestamp.

From repository root:

```sh
python -m pip install numpy pandas
python eval/research/offset/prepare.py
node --import ./eval/register.mjs eval/research/offset/study.mjs eval/research/offset/paired-input.json /tmp/offset-results.json
cmp eval/research/offset/results.json /tmp/offset-results.json
```

## Decision

January fit; February selects lowest MAE subject to absolute hot bias no worse than M0, minimum 200 distinct hours and 200 distinct hot hours; March calibrates; April–June tests. No test-set selection. M4 selected only in Berlin at day 0; M0 selected in the other seven qualifying groups. Hamburg failed the hot-hours gate (186), so no method is qualified there. Five of eight tested March-to-April/May bands cover at least 80%; three do not. June has no same-season band. The winter-defined hot threshold is exploratory, not proof of heatwave performance.

Do **not** promote any new production estimator on these results. The retrospective data do not establish issue-time availability, the reduced ensemble is not full M1, and data rights/assimilation independence need explicit qualification. No result transfers to Mumbai or ward-level accuracy. A subsequent validation must freeze a larger model lineup, use exact issued runs with recorded availability, independent qualified reference observations, block-bootstrap time and site clusters, and test multiple seasons and geographies. Use forward verification rather than treating this archive as an operational log.
