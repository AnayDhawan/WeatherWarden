# Proposed ward unit: London (#66, WP-04)

Read 31 December 2026. **Recommendation only, pending the owner decision in TEAM_PLAN §6 and a build-size review; no routes yet.**

| Field | Decision |
|---|---|
| Unit | Electoral ward (including the City of London's historical wards). The alternative is 33 borough/local-authority units, but these are coarser. |
| Authority | Office for National Statistics, with Ordnance Survey boundary data; Greater London Authority cross-check. |
| Dataset | Wards (December 2025) Boundaries UK BGC (20 m generalised, coastal-clipped), ONS. |
| Count | 704 distinct official ward codes, in 33 local authorities; exact names and codes matched with GLA's London Wards (2025) layer. |
| Naming | Stable official `WD25CD` code for URL id, official `WD25NM` name. Display borough when duplicate names occur. Do not generate IDs by names. |
| License | OGL v3.0; ONS dataset item links to the ONS geography licence, which explicitly covers digital boundary products. |
| Fallback | London city-only, including locations outside the registry. City-basis weather does not become ward measurements. |

Source: Office for National Statistics licensed under the Open Government Licence v.3.0. Contains OS data © Crown copyright and database right 2025. [Licence and required attribution](https://www.ons.gov.uk/methodology/geography/licences). The candidate CSV contains official codes/names and borough codes/names only; no polygons copied. [Dataset catalogue](https://ckan.publishing.service.gov.uk/dataset/wards-december-2025-boundaries-uk-bgc); [exact ArcGIS item](https://www.arcgis.com/sharing/rest/content/items/5cc0a7e3aa194a1080026eb13ce48dbe?f=json).

Exact retrieval requests (31 Dec 2026):
- [ONS query](https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/WD_DEC_2025_UK_BGC/FeatureServer/0/query?where=LAD25CD%20LIKE%20%27E090%25%27&outFields=WD25CD%2CWD25NM%2CLAD25CD%2CLAD25NM&returnGeometry=false&f=json).
- [GLA independent registry cross-check](https://gis.london.gov.uk/arcgis/rest/services/apps/webmap_context_layer/FeatureServer/18/query?where=1%3D1&outFields=ward_code,ward_name&returnGeometry=false&f=json). This cross-check confirms identity, not independent origin of the boundaries.

Run `python scripts/wards/london-registry.py ons-london.json gla-london.json /tmp/london.csv`; compare to `docs/wards/candidates/london-2025.csv`. Revalidate if a source changes or a new boundary vintage is proposed. Do not assume official ward borders correspond to temperature or pollution fields. Activation requires owner agreement on the unit, attributable rendering, registry sync, build size and boundary topology/locate tests. 704 additional generated routes could materially increase build work.

Frozen SHA-256 of the acquired source responses:
- `ons-london.json`: `91cba9e81769d714e667236a60f9f0618eee3357e75105e2b7fa3827ad1ea1cf`
- `london.json`: `a41704991afc08005d608438040591ca18838e2465c866398c9ffc64dc6e9074`
- `ons-item.json`: `1003f38dba39fe9c8e88fac92421422da9c50de6a3245d86e204727d3f16dc3c`
