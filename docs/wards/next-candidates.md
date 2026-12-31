# Remaining WP-04 candidates (not activated)

Read 31 December 2026. London and Delhi separately documented. The other existing registries (Mumbai, Singapore, New York, San Francisco) are untouched. For Berlin, Paris and McMurdo the following official sources were confirmed. These are source recommendations, not completed registries.

| City | Proposed unit | Authority / source | Rights and next check |
|---|---|---|---|
| Berlin | Bezirke (districts) | [Berlin Senate ALKIS WFS](https://daten.berlin.de/datensaetze/alkis-berlin-bezirke-wfs-ced31d7d) | DL-DE Zero 2.0; retrieve feature list and count, stable IDs, confirm naming and owner choice. |
| Paris | Municipal arrondissements | [City of Paris arrondissements](https://opendata.paris.fr/explore/assets/arrondissements/export/) | 20 rows; ODbL. Review attribution/share-alike obligations before import. |
| McMurdo | None | [US Antarctic Program station maps](https://www.usap.gov/sciencesupport/4134/) | Research station rather than a municipality. No invented wards, city/station-only fallback. No map redistribution needed. |
| Bengaluru, Dubai, Melbourne, Nairobi, Rio de Janeiro, Stockholm, Sydney | Pending | Official boundary edition and rights not yet established | Keep the city-only fallback; do not import crowdsourced shapes without provenance, compatibility review and owner agreement. |

All proposals must pass: authoritative version, redistribution rights, geography coverage, unique official codes, duplicate-name disambiguation, valid geometry, boundary-edge behaviour, generated-route budget, and explicit city-level data fallback. Data precision and polygon precision are separate.
