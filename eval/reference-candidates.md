# Reference acquisition plan (#61, WP-07)

Reviewed 2027-01-02. This is a source triage, not a qualified station registry. Every city below remains **unvalidated** in ground-truth.json. An accessible catalogue does not establish station coverage, hourly availability, forecast independence, product reuse rights or an accuracy result. No data are redistributed here.

## Temperature candidates for all configured cities

The [NOAA GHCN-hourly catalogue](https://www.ncei.noaa.gov/products/global-historical-climatology-network-hourly) is a useful shared starting point; it supersedes ISD and combines observations from multiple national networks. Use [station histories and inventories](https://www.ncei.noaa.gov/products/land-based-station/station-histories) to match physical sites and periods, not just airport identifiers. NOAA reports ongoing archive migration/access delays. Do not assume every input to a multi-agency archive is licensed identically, or that a station record is independent of a forecast model. Verify the particular product and origin before use. The older [ISD catalogue](https://www.ncei.noaa.gov/access/search/data-search/global-hourly/) is retained only for reproduction or special cases.

| City (config slug) | First source to investigate | Rights / qualification still needed |
|---|---|---|
| bengaluru | [IMD Data Service Portal](https://dsp.imdpune.gov.in/), GHCN-hourly | AWS historical access, cost, reuse permissions and urban sites; local network alternatives not verified. |
| berlin | [DWD CDC hourly air temperature](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/air_temperature/); observations already used in offset research | [CC BY 4.0 terms](https://opendata.dwd.de/climate_environment/CDC/Terms_of_use.pdf); physical-site deduplication (EDDB/00427), exact forecast availability and assimilation independence. |
| delhi | IMD Data Service Portal, GHCN-hourly | Request stations covering the actual city/NCR footprint, metadata and permissions; do not treat one airport as representative. |
| dubai | GHCN-hourly | Identify actual provider and licensed archive; identify non-airport stations; local catalogue not verified. |
| london | [Met Office MIDAS Open hourly v202607](https://catalogue.ceda.ac.uk/uuid/d04207b551674c07801b7d4e6d883e50/) | OGL v3, CEDA account required, dataset citation required. Select urban sites and check archive dates, height and independence. |
| mcmurdo-antarctica | [AMRDC McMurdo station archive](https://amrdc.ssec.wisc.edu/usap/mcmurdo) | Free access advertised; specific reuse terms, surface observation frequency, station dates, location and QC need verification. Research station, not a ward network. |
| melbourne | [BoM Climate Data Online](https://www.bom.gov.au/climate/data/), GHCN-hourly | Hourly archive/terms require specific clearance; see BoM below. |
| mumbai | IMD Data Service Portal, GHCN-hourly, existing VABB/VAJJ/VANM candidate IDs | Dense independent urban AWS records, timestamps and permissions missing. Airport observations alone cannot validate ward fields. |
| nairobi | GHCN-hourly | Confirm originating agency, local hourly archive and terms; local catalogue not verified. |
| new-york-city | GHCN-hourly, existing KNYC/KLGA/KJFK/KEWR/KTEB candidate IDs | Match each physical station and period; distinguish airport and park siting; verify dataset terms, QC and independent forecasts. |
| paris | [Meteo-France hourly climatological data](https://www.data.gouv.fr/datasets/donnees-climatologiques-de-base-horaires) | Open Licence 2.0 with Meteo-France source attribution, department-level compressed CSVs; choose actual sites and check release/time fields and assimilation. |
| rio-de-janeiro | [INMET annual automatic-station archives](https://portal.inmet.gov.br/dadoshistoricos/) | Official hourly archives listed; raw AWS observations are not provider-QC'd per [INMET access instructions](https://portal.inmet.gov.br/noticias/saiba-como-acessar-os-dados-meteorol%25C3%25B3gicos-dispon%25C3%25ADveis-no-site-do-inmet). Verify terms and apply QC before use. |
| san-francisco | GHCN-hourly | Identify city/coastal sites separately from the airport; verify coverage and original metadata. |
| singapore | [NEA open air-temperature API](https://data.gov.sg/datasets/d_66b77726bbae1b33f218db60ff5861f0/view), date and pagination parameters; official excerpt parser exists | [Open Data Licence](https://data.gov.sg/open-data-licence); acknowledge source, check complete date/page acquisition and QC. Never use a station observation to verify a fusion that includes that same observation. NUS independent campus data is research evidence, not city-wide proof. |
| stockholm | [SMHI meteorological observations portal](https://opendata.smhi.se/metobs/) | Inspect parameter, station, hourly archive and specific licence before acquisition; review coastal and urban siting. |
| sydney | BoM Climate Data Online, GHCN-hourly | Hourly archive/terms require specific clearance; see BoM below. |

BoM: the [copyright page](https://www.bom.gov.au/copyright) distinguishes specifically licensed material from default personal or internal organisational use. Default use does not permit supplying it to others. Ask for written clarification covering the exact hourly dataset, automated retrieval, publishing derived error summaries, and whether any redistribution is allowed; do not scrape the website or infer permission. Coordinate with Yash (W2-22). A public metric is distinct from internal analysis and from publishing raw files.

## Acquisition checklist

1. Record source URL and version, terms URL, attribution, permitted uses and contact if unclear. Separate raw redistribution, derived aggregate publication and API access rights. Keep unapproved material out of the repository.
2. Freeze station ID, physical site ID (aliases mapped), location/elevation, sensor height and exposure, station moves and instrument changes, measured quantity, units, time zone, timestamp convention, quality flags and archive dates. Distinguish actual station measurements from models, daily summaries and satellite land-surface temperature.
3. Record retrieval time and source hashes. Do not invent historical observation release times. Reject unknown forecast initialization, publication/availability or wrong valid time. Collocate model predictions with station coordinates, not an arbitrary city centre.
4. Check whether the station is used in the tested forecast or observed blend; hold it out of the estimator, and document forecast assimilation if known. A QC-passed point is not necessarily an independent test.
5. Use common support, count distinct UTC hours separately from station-hour pairs, and report insufficient coverage rather than interpolate a fake observation. Use chronological training, selection, calibration and test blocks. Require at least 200 distinct paired hours for public scores, and the planned 90 days plus an extreme-event window wherever feasible. Treat autocorrelated station-hours as dependent; assess day/site block uncertainty.
6. Submit the evidence and exact terms for maintainer review. Only then consider marking a city qualified or publishing aggregate results. Do not set TEMP_METHOD or activate any uncertainty band from this document.

## Mumbai request

IMD lists historical data procurement and an AWS/ARG contact at [the Data Service Portal](https://dsp.imdpune.gov.in/): data.service@imd.gov.in and awslabpune@gmail.com. The portal has free series as well as a cost-estimate and registration flow; free access to the required hourly AWS archive is not established. Request a no-cost student/open-source research arrangement for hourly near-surface air-temperature observations (2025 to 2026 if available), station metadata and QC, with the right to publish attributed derived aggregate evaluation; ask about raw-data redistribution separately. Include geographically diverse coastal, inland, vegetated and built-up sites; request humidity, wind and sensor metadata where available. Do not request personally identifiable location data. If the response restricts use or data are unavailable, record the restriction and keep the Mumbai ward estimator unvalidated.

No account created, no emails sent, no data acquired in this source review. The meteorological checklist does not qualify AQ or WBGT; these need separate measured variables, station networks and rights review.
