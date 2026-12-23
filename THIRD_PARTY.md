# Third-party credits

WeatherWarden uses the data and fonts below. Each keeps its own licence; the project's own licences (Apache-2.0 for code, CC BY 4.0 for `design/` and `brand/`) do not cover them. The licence and attribution text for each data source is the one recorded in `web/src/lib/data/registry/sources.ts`, which is what the site shows on every page that uses the source.

## Data sources

Only sources with an adapter in `web/src/lib/data/sources/` are listed.

| Source | Licence | Attribution the site shows | Terms |
|---|---|---|---|
| Open-Meteo forecast | CC BY 4.0 (Open-Meteo data licence) | Weather data by Open-Meteo.com (https://open-meteo.com/) | https://open-meteo.com/en/terms |
| Open-Meteo air quality (CAMS) | CC BY 4.0 (Open-Meteo), with CAMS ENSEMBLE data provider credit | Air quality data: CAMS ENSEMBLE data provider, via Open-Meteo.com | https://open-meteo.com/en/docs/air-quality-api |
| NEA Singapore, via data.gov.sg | Singapore Open Data Licence v1.0 | Contains information from NEA datasets accessed via data.gov.sg, which is made available under the terms of the Singapore Open Data Licence version 1.0 (https://data.gov.sg/open-data-licence) | https://data.gov.sg/open-data-licence |
| DWD Open Data (Deutscher Wetterdienst) | CC BY 4.0 / GeoNutzV (DWD terms of use) | Quelle: Deutscher Wetterdienst (modified: converted and combined by WeatherWarden) | https://opendata.dwd.de/climate_environment/CDC/Terms_of_use.pdf |
| US National Weather Service, api.weather.gov | US Government work, public domain | Observations from the US National Weather Service (weather.gov) | https://www.weather.gov/documentation/services-web-api |
| AviationWeather.gov METAR | NOAA/NWS Aviation Weather Center service; no licence text on the API page | Aviation Weather Center, NOAA/NWS (aviationweather.gov); METAR reports by the national aviation authorities | https://aviationweather.gov/data/api/ |
| US EPA AirNow | AirNow Data Use Guidelines (US EPA) | Air quality data from AirNow (U.S. EPA and partner agencies); preliminary, not fully validated | https://docs.airnowapi.org/faq |
| OpenAQ v3 | Per data provider (each location carries its own licence flags) | Air quality data from OpenAQ (https://openaq.org) and the original data providers named on each station | https://docs.openaq.org/about/faq |
| CPCB, via data.gov.in | Government Open Data License, India (GODL-India) | Source: Central Pollution Control Board (CPCB), via data.gov.in, under GODL-India | https://data.gov.in/government-open-data-license-india |
| Defra UK-AIR | Open Government Licence v3.0 | Contains public sector information licensed under the Open Government Licence v3.0. Source: Defra UK-AIR (https://uk-air.defra.gov.uk) | https://uk-air.defra.gov.uk/about-these-pages |

METAR reports come from many national aviation authorities, each with its own terms for redistribution. Check those terms before reusing the reports outside this project.

## Datasets shipped in the repo

Files under `data/`. Source and licence text is copied from where the repo records it (pipeline script headers, `docs/DATA-DICTIONARY.md`, the city configs in `web/src/lib/cities/`). Where nothing is recorded, the row says so.

| File | Source | Licence | Recorded in |
|---|---|---|---|
| `data/bmc_wards.geojson` | Datameet Municipal Spatial Data (BMC wards), https://github.com/datameet/Municipal_Spatial_Data/tree/master/Mumbai | CC BY-SA 2.5 India, stated in that folder's Readme (read 2026-12-23). The Datameet repository as a whole defaults to CC BY 4.0, but this folder says otherwise. Not covered by this project's Apache-2.0 or its CC BY 4.0 (which covers `design/` and `brand/` only) | `web/src/lib/cities/mumbai.json`, `docs/DATA-DICTIONARY.md` |
| `config/wards/geometry/mumbai.json` (and its copy in `web/generated/config/`) | The BMC ward polygons above, simplified to about 50 m by `scripts/wards/simplify.mjs` and used by `POST /api/locate` | An adaptation of CC BY-SA 2.5 India data, so share-alike fixes its licence: it stays CC BY-SA 2.5 India (or a licence BY-SA lists as compatible), whatever licence the rest of the repository has. It carries the credit, licence and source in the file itself and is credited in `NOTICE`. No licence file was added (CLAUDE.md rule 6); whether to add one is the owner's call | `scripts/wards/simplify.mjs` |
| `data/slumClusters.geojson` | Datameet slum-cluster polygons (a one-off Mumbai digitisation) | licence not recorded here: confirm before reuse | `web/src/lib/cities/mumbai.json`, `docs/DATA-DICTIONARY.md` |
| `data/pune_wards.geojson` | Datameet Municipal Spatial Data (PMC admin wards, 2017), https://github.com/datameet/Municipal_Spatial_Data/tree/master/Pune | licence not recorded here: confirm before reuse | `web/src/lib/cities/pune.json` |
| `data/census2011_ward_age_mumbai.csv` | Census of India 2011, Primary Census Abstract, Greater Mumbai (M Corp.), Census ward level, as redistributed by OpenCity (https://data.opencity.in/dataset/mumbai-ward-wise-census-data) | "Other (Public Domain)", as labelled by OpenCity | `pipeline/build_census_table.py` |
| `data/cache/ne_10m_land.zip`, `data/cache/ne_10m_minor_islands.zip` | Natural Earth 1:10m physical vectors | Public domain, no attribution required (credited anyway) | `pipeline/12_hero_region.py` |
| `data/hero_region.json` | Built by `pipeline/12_hero_region.py` from the Natural Earth files above | Public domain (Natural Earth), per the file's own `licence` field | `pipeline/12_hero_region.py` |

Files built by the pipeline from the sources above and from the Earth Engine inputs named in `pipeline/_indicators.py` (Landsat 8/9 Collection 2, public domain; WorldPop 100 m, CC BY 4.0; OpenStreetMap, ODbL; ESA WorldCover 10 m, CC BY 4.0). The licence of these derived files is not recorded: licence not recorded here: confirm before reuse.

- Grid and cells: `grid_1km.geojson`, `grid_1km_gee.geojson`, `grid_1km_vectors.geojson`, `cells.csv`, `cells.geojson`, `cells_hvi.geojson`, `cells_nbs.geojson`, `cells_ndvi_change.geojson`, `snapshot_cells.geojson`
- Wards: `wards_hvi.geojson`, `snapshot_wards.geojson`, `ward_profiles.json`, `ward_timeseries.json`, `hero_city.json`
- Model outputs: `hvi_pca_log.json`, `hvi_uncertainty.json`, `sensitivity.json`, `sensitivity_chart.png`, `weighting_comparison.json`, `rollup_comparison.json`, `lst_validation.json`, `nbs_recommendations.json`, `snapshot_nbs_recommendations.json`, `budget_allocation.json`, `pipeline_run_log.json`

## Fonts

| Font | Licence | Copyright | Files |
|---|---|---|---|
| Jersey 10 | SIL Open Font License 1.1 | Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jersey) | `brand/fonts/jersey-10/` (licence: `OFL.txt`) |
| JetBrains Mono | SIL Open Font License 1.1 | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) | `brand/fonts/jetbrains-mono/` (licence: `OFL.txt`) |
