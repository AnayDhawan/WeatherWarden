# Method card: US AQI (headline for every city)

- Method id: `us-aqi/2024-05`. Code: `web/src/lib/aqi/us.ts`, `nowcast.ts`. Table: `web/src/lib/aqi/tables/us-aqi-2024-05.json`.
- Source: EPA Technical Assistance Document, EPA-403/B-26-003 (May 2026), Table 6 and Equation 1; PM2.5 fact sheet (2024). Read 2026-11-26.
- Inputs: PM2.5 and PM10 NowCast concentrations (ug/m3); 8 h mean O3, 1 h NO2 and SO2, 8 h CO converted from ug/m3 at EPA reference conditions (25 C, 760 mm Hg).
- Steps: truncate the concentration (PM2.5 0.1, PM10 1, O3 0.001 ppm, CO 0.1 ppm, SO2 and NO2 1 ppb); Equation 1 between the two breakpoints; round to nearest integer; AQI is the highest sub-index. Above 500 the last segment is extended.
- PM2.5 breakpoints (2024, in force from 2024-05-06): 0-9.0, 9.1-35.4, 35.5-55.4, 55.5-125.4, 125.5-225.4, 225.5-325.4 for AQI 0-50, 51-100, 101-150, 151-200, 201-300, 301-500.
- Real-time limits: O3 uses the 8 h running mean, not EPA's O3 NowCast (a 2-week regression method we do not implement). SO2 at or above 305 ppb needs a 24 h average; without it the sub-index is fixed at 200 and flagged `so2-needs-24h-average`.
- Known discrepancy: the TAD worked example for 1 h O3 0.162 ppm prints 148; Equation 1 gives 147.49, so 147. We follow the equation.
- Always shown with the raw concentration and the averaging window.
