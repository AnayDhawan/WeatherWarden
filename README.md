# WeatherWarden

E2E Worldwide Weather Data.

WeatherWarden is a weather site with a page for each of 16 cities. Every city opens on a pixel-art scene of the city, drawn in code and lit by the city's real time of day. Under it: temperature, air quality, humidity, wind, the next 24 hours and the next days, each number with its source, its date and whether it was measured or modelled.

The project grew out of an earlier Mumbai ward-level heat vulnerability project. Some folders still hold that project's code, marked as legacy below.

## What works today, and what does not yet

This is an early public build. The site says plainly on every page what it does not know, and so does this list.

**Working**
- 16 city pages, each with its own scene: the landmarks drawn as a program, not an image, with day, dusk, night and dawn from the sun's real position, and a little motion (boats on the water, traffic on the roads, birds, clouds). Scene motion stops with reduced motion or with animations turned off in settings.
- The data layer in `web/src/lib/data/`: source adapters (Open-Meteo forecast and air quality, OpenAQ, AirNow, NWS, METAR, DWD, UK-AIR, India CPCB, Singapore NEA and more), quality checks, a merge into one snapshot per city, air quality indices (US AQI, India NAQI, European AQI, UK DAQI) and a heat-stress estimate (WBGT).
- A JSON API under `/api/v1`: `cities`, and per city the snapshot, `hourly`, `daily`, `aq` (raw concentrations and the index), `accuracy` (not validated yet) and `ward/<id>` (city-level values, labelled as such). Open CORS, cache headers, a rate limit, and the credit lines of the sources used on every answer. The OpenAPI 3.1 description is at `/docs/api/openapi.json`, the endpoint list at `/docs/api`.
- Ward pages for Mumbai's 24 wards, Singapore's 55 planning areas, New York's 59 community districts and San Francisco's 11 supervisor districts, with city-level numbers only (see the honesty rule). The unit chosen per city and its source are in `docs/wards/`.
- Settings stored only on your device: units, air quality index and source, animations. Day and night themes.

**Not yet**
- **Sample data.** The pages show a recording made on 2026-11-26, replayed, and every page says so. Live numbers need API keys and a scheduler; the switch is one line in `web/src/lib/ww/snapshots.ts`.
- **Written copy.** Every text block that is not a label or a number reads "Placeholder: final copy not written yet."
- **Ward-level values.** They do not exist yet. Ward pages show the city's numbers and say how far away the air quality station is.
- **Accuracy.** Forecast accuracy is not validated yet. Pages mark it "unvalidated".
- **Dashboard.** `/dashboard` is a shell: saving places comes in a later release.
- **MCP server.** `mcp/server/` is still the earlier Mumbai heat project's server and is due for a rewrite.

## Honesty rule

Neighbourhood values are modelled from satellite and forecast data, not measured on your street. Every page that shows such a value says so. Sample data is labelled as sample data. A number without a data date is never shown.

## Run it locally

Needs Node 24 (see `.nvmrc`).

```bash
cd web
npm ci
npm run dev          # http://localhost:3000
```

Before a pull request, from `web/`:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
npm run sync:check
npm run size
bash ../scripts/check-rebrand.sh
```

More detail, including optional environment variables: [docs/DEV_SETUP.md](docs/DEV_SETUP.md).

## Folder map

| Folder | What it holds |
|---|---|
| `web/` | The Next.js site (deploy root) |
| `web/src/scenes/` | Scene engine, the 16 city drawing programs and the motion layer |
| `web/src/lib/data/` | Source adapters, quality checks, fusion, snapshot service |
| `web/src/lib/aqi/`, `web/src/lib/heat/` | Air quality indices and heat stress |
| `config/cities/`, `config/wards/` | One YAML per city, ward registries (Mumbai) |
| `brand/` | Logo, wordmark, tokens, fonts, backgrounds; copied into `web/` by `npm run sync` |
| `design/` | Page designs and the scene reference art |
| `eval/` | Accuracy harness (not deployed) |
| `clients/` | TypeScript and Python clients for `/api/v1`, not published yet |
| `pipeline/`, `data/` | Legacy code from the earlier Mumbai heat project (its old pages are parked under `web/`, outside the build) |
| `apps/` | Empty for now: the macOS desktop app is planned for a later phase |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md). Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License and credit

- **Code** is licensed under the [Apache License 2.0](LICENSE). See also [NOTICE](NOTICE).
- **Art and brand files** in `design/` and `brand/` are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ([design/LICENSE](design/LICENSE), [brand/LICENSE](brand/LICENSE)). Credit is required wherever they are used: "WeatherWarden, by Anay Dhawan and the WeatherWarden team, CC BY 4.0".
- **The fonts** in `brand/fonts/` keep their own licence, the SIL Open Font License 1.1.
- **The WeatherWarden name and logo** are not licensed. Neither licence grants trademark rights.
- **Weather and air quality data** stay under each source's own terms.

## Third-party credits

Data from Open-Meteo, NEA Singapore (data.gov.sg), Deutscher Wetterdienst, the US National Weather Service, AviationWeather.gov, US EPA AirNow, OpenAQ, CPCB (data.gov.in) and Defra UK-AIR; fonts Jersey 10 and JetBrains Mono (SIL OFL 1.1). Licences and the attribution text for each: [THIRD_PARTY.md](THIRD_PARTY.md).
