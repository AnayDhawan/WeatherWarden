# Method card: India NAQI (CPCB), opt-in local index

- Method id: `cpcb-naqi/2014`. Code: `web/src/lib/aqi/cpcb.ts`. Table: `tables/cpcb-naqi.json`.
- Source: Ministry of Environment release 2014-10-17 (PIB) and the IES page with worked examples. cpcb.nic.in failed TLS verification from the build machine, so the CPCB primary page was not read. Read 2026-11-26.
- Averaging: 24 h for PM2.5, PM10, NO2, SO2; 8 h for O3 and CO (mg/m3). A 24 h sub-index needs 16 of 24 hours. Overall AQI needs 3 pollutants, one of them PM2.5 or PM10; overall = highest sub-index.
- Formula: A(k-1) + (C - U(k-1)) x (A(k) - A(k-1)) / (U(k) - U(k-1)). PM2.5 150 gives 323.08 so 323; 45 gives 75. Rounding to nearest integer is our reading of the examples.
- PM above 999 ug/m3: excluded and flagged `analyser-range-exceeded` (CPCB said in Nov 2026 it excludes such readings and is reviewing the method; per BUILD_PLAN appendix A). Never capped.
- Severe band (above the last limit, for example PM2.5 over 250): no published formula was found. We return 400, band Severe, flag `severe-band-formula-unverified`. Still [VERIFY].
- Open: 8 h pollutants need 6 of 8 hours here (assumption: 75 percent, mirroring 40 CFR 50.8). Gap rule: the IES text says PM2.5 31 gives 51; the published formula gives 51.67 (52). We use the formula, which also matches the 75 and 150 fixtures.
