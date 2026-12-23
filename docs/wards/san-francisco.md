# Ward unit: San Francisco (W1-21)

Read 2026-12-23. The registry is `config/wards/san-francisco.yaml`.

| | |
|---|---|
| Ward unit | Supervisor district (2022 boundaries). San Francisco has no wards. Supervisor districts are the city's only codified internal units. |
| Authority | Board of Supervisors; boundaries set by the San Francisco Redistricting Task Force after the 2020 census (April 2022) |
| Boundary dataset | DataSF "Current Supervisor Districts", dataset `cqbw-m5m3`, 11 features, updated 2025-12-02 |
| Link | https://data.sf.gov/d/cqbw-m5m3 |
| Licence | Open Data Commons Public Domain Dedication and License (PDDL 1.0), stated in the dataset metadata |
| Count | 11 |
| Naming | "District N"; id is `district-N`. The dataset also holds each supervisor's name; it is not copied. |
| Fallback | A point outside every district, or a city page, shows the whole city. |

The choice and the alternative:
- Chosen: supervisor districts. They are the only official, codified units, and they are numbered, so no name is made up.
- Not chosen: the 41 "Analysis Neighborhoods" (DataSF `j2bu-swwd`, PDDL). Residents know them far better and a microclimate fits them better, but the dataset says plainly that they are not codified in the Planning Code, "NOT statistical boundaries", and not an official map of neighborhood boundaries. Per the project rule (no invented wards for a city without an official unit) they are not the registry. The owner can switch: the 41 names are in the dataset's `nhood` field and the change is one file.
- 11 districts is a coarse grid for a city whose fog and heat differ by a few kilometres; the page says so by showing city values and the station distance.
