# Method card: UK DAQI (Defra), opt-in local index

- Method id: `uk-daqi/uk-air`. Code: `web/src/lib/aqi/daqi.ts`. Table: `tables/uk-daqi.json`. Source: https://uk-air.defra.gov.uk/air-pollution/daqi (OGL v3.0), read 2026-11-26. UK-AIR says it is being replaced during 2026; re-check then.
- Index 1 to 10 from the worst pollutant: O3 running 8 h mean, NO2 1 h, PM2.5 and PM10 24 h means. Bands: 1-3 Low, 4-6 Moderate, 7-9 High, 10 Very High.
- SO2 is defined on 15 minute means; hourly data cannot give it, so SO2 is ignored.
- Values are rounded to whole ug/m3 before lookup (assumption, the page lists whole-number ranges).
