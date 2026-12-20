# Method card: EAQI (EEA), opt-in local index

- Method id: `eaqi/2024-17`. Code: `web/src/lib/aqi/eaqi.ts`. Table: `tables/eaqi-2024-17.json`.
- Source: ETC HE Report 2024/17, Table 5.2 (final agreed bands, hourly ug/m3), from its Zenodo record (EEA pages unreachable on 2026-11-26). Read 2026-11-26.
- Bands (upper limits Good, Fair, Moderate, Poor, Very poor): PM2.5 5, 15, 50, 90, 140; PM10 15, 45, 120, 195, 270; O3 60, 100, 120, 160, 180; NO2 10, 25, 60, 100, 150; SO2 20, 40, 125, 190, 275. Above the last is Extremely poor.
- Index = worst pollutant. Values are rounded to whole ug/m3 first (assumption, the report does not say).
- Health text: link only. The report's Table 6.1 layout could not be mapped to bands without guessing.
