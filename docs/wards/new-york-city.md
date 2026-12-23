# Ward unit: New York City (W1-21)

Read 2026-12-23. The registry is `config/wards/new-york-city.yaml`.

| | |
|---|---|
| Ward unit | Community district. Charter-mandated, each has a community board; they are the city's standard local geography for services and reporting. |
| Authority | Department of City Planning (DCP) |
| Boundary dataset | NYC Open Data "Community Districts", dataset `5crt-au7u`, 71 features: 59 community districts and 12 joint interest areas (major parks and airports that belong to no district) |
| Link | https://data.cityofnewyork.us/d/5crt-au7u (DCP page: https://www.nyc.gov/content/planning/pages/resources/datasets/community-districts) |
| Licence | Not stated in the dataset metadata (no licence field). It is NYC Open Data, published by DCP; the terms of use text was not found on a page reachable to automated access on 2026-12-23. [VERIFY] before boundary files are copied into the repo. The registry holds ids and names only. |
| Count | 59 (Manhattan 12, Bronx 12, Brooklyn 18, Queens 14, Staten Island 3) |
| Naming | "Borough Community District N"; id is `manhattan-1` and so on; `gid` is the official BoroCD code (101 to 112, 201 to 212, 301 to 318, 401 to 414, 501 to 503). |
| Fallback | A point in a joint interest area (Central Park, JFK and LaGuardia airports and so on) or outside every district shows the whole city. The 12 joint interest areas are not wards. |

Alternatives not chosen: the 262 Neighborhood Tabulation Areas (census-based statistical units, not governance) and the 51 council districts (political, redrawn after each census). Community districts are stable and well known to residents.
