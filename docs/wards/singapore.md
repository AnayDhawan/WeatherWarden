# Ward unit: Singapore (W1-21)

Read 2026-12-23. The registry is `config/wards/singapore.yaml`.

| | |
|---|---|
| Ward unit | Planning area. Singapore has no wards; electoral divisions change often and say nothing about place. The Urban Redevelopment Authority divides the island into 5 regions, 55 planning areas and 332 subzones. |
| Authority | Urban Redevelopment Authority (URA) |
| Boundary dataset | "Master Plan 2019 Planning Area Boundary (No Sea)", data.gov.sg dataset `d_4765db0e87b9c86336792efe8a1f7a66`, GeoJSON, 55 features, last updated 2019-12-23 |
| Link | https://data.gov.sg/datasets/d_4765db0e87b9c86336792efe8a1f7a66/view |
| Licence | Singapore Open Data Licence (shown on the dataset page; the dataset API metadata has no licence field). Already in the source registry as the NEA licence: https://data.gov.sg/open-data-licence |
| Count | 55 |
| Naming | The official upper case names in title case; id is the slug of the name (`ang-mo-kio`). The official two letter codes are below and are not stored in the registry (the schema has no field for them). |
| Fallback | A point outside every planning area, or a city page, shows the whole city. The boundary file is described as indicative and "no sea": coastal points can fall in no area. |

Notes for whoever reviews it:
- Several planning areas have almost no residents (Western Water Catchment, Central Water Catchment, Western Islands, Southern Islands, North-Eastern Islands, Straits View, Changi Bay, Marina East and others). They are real units of the official list, so they are kept; whether a ward page for each is wanted is the owner's call. Nothing about their population is claimed here.
- Weather stations: NEA's 16 air temperature stations are not one per planning area, so a ward shows city values and its nearest station distance, as every ward does (`docs/WARD_SNAPSHOT.md`).
- No polygons are stored. `POST /api/locate` still answers "city only" in Singapore until an outline file is added with `scripts/wards/simplify.mjs`.

## Official codes

| Planning area | Code |
|---|---|
| Ang Mo Kio | AM |
| Bedok | BD |
| Bishan | BS |
| Boon Lay | BL |
| Bukit Batok | BK |
| Bukit Merah | BM |
| Bukit Panjang | BP |
| Bukit Timah | BT |
| Central Water Catchment | CC |
| Changi | CH |
| Changi Bay | CB |
| Choa Chu Kang | CK |
| Clementi | CL |
| Downtown Core | DT |
| Geylang | GL |
| Hougang | HG |
| Jurong East | JE |
| Jurong West | JW |
| Kallang | KL |
| Lim Chu Kang | LK |
| Mandai | MD |
| Marina East | ME |
| Marina South | MS |
| Marine Parade | MP |
| Museum | MU |
| Newton | NT |
| North-Eastern Islands | NE |
| Novena | NV |
| Orchard | OR |
| Outram | OT |
| Pasir Ris | PR |
| Paya Lebar | PL |
| Pioneer | PN |
| Punggol | PG |
| Queenstown | QT |
| River Valley | RV |
| Rochor | RC |
| Seletar | SL |
| Sembawang | SB |
| Sengkang | SE |
| Serangoon | SG |
| Simpang | SM |
| Singapore River | SR |
| Southern Islands | SI |
| Straits View | SV |
| Sungei Kadut | SK |
| Tampines | TM |
| Tanglin | TN |
| Tengah | TH |
| Toa Payoh | TP |
| Tuas | TS |
| Western Islands | WI |
| Western Water Catchment | WC |
| Woodlands | WD |
| Yishun | YS |
