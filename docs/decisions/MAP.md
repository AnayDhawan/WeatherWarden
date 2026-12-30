# Map tiles (W2-29, P10-04)

Decided 2026-12-29. Status: no map for now.

## Options

| Option | Cost to the page (gzip) | Also needs |
|---|---|---|
| No map | 0 | nothing |
| Leaflet | about 42 kB | a tile source and its terms |
| MapLibre | about 200 to 270 kB | vector tiles, for example self-hosted PMTiles with OpenStreetMap attribution |

Sizes are from BUILD_PLAN P10-04 (checked 2026-11-25).

## Decision

No map. Wards are chosen with the list, the search box and `POST /api/locate`.

## Why

- The city route has 201 kB of first-load JavaScript (`npm run size`) and already uses about 192 kB. Leaflet alone does not fit unless it is lazy, and MapLibre is larger than the whole budget.
- No ward-level values exist yet. A smooth map of temperature or air quality would suggest a precision the data does not have.
- A public tile server adds a third party, a terms page to follow and a CSP entry.

## When to look again

When ward-level values exist. Then: Leaflet, loaded only after a "Show map" button, with OpenStreetMap attribution.

This unblocks W2-06.
