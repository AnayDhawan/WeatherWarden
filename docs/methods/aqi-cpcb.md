# Method card: India NAQI (CPCB), opt-in local index

- Method id: `cpcb-naqi/2014`. Code: `web/src/lib/aqi/cpcb.ts`. Table: `tables/cpcb-naqi.json`.
- Source: Ministry of Environment release 2014-10-17 (PIB) and the IES page with worked examples. cpcb.nic.in failed TLS verification from the build machine, so the CPCB primary page was not read. Read 2026-11-26.
- Averaging: 24 h for PM2.5, PM10, NO2, SO2; 8 h for O3 and CO (mg/m3). A 24 h sub-index needs 16 of 24 hours. Overall AQI needs 3 pollutants, one of them PM2.5 or PM10; overall = highest sub-index.
- Formula: A(k-1) + (C - U(k-1)) x (A(k) - A(k-1)) / (U(k) - U(k-1)). PM2.5 150 gives 323.08 so 323; 45 gives 75. Rounding to nearest integer is our reading of the examples.
- PM above 999 ug/m3: excluded and flagged `analyser-range-exceeded` (CPCB said in Nov 2026 it excludes such readings and is reviewing the method; per BUILD_PLAN appendix A). Never capped.
- Severe band (above the last limit, for example PM2.5 over 250): no published formula was found. We return 400, band Severe, flag `severe-band-formula-unverified`. Still [VERIFY].
- Open: 8 h pollutants need 6 of 8 hours here (assumption: 75 percent, mirroring 40 CFR 50.8). Gap rule: the IES text says PM2.5 31 gives 51; the published formula gives 51.67 (52). We use the formula, which also matches the 75 and 150 fixtures.

## Checked against the primary report (W1-17, 2026-12-23)

- Primary source now read: CPCB, "National Air Quality Index", Control of Urban Pollution Series CUPS/82/2014-15, 58 pages (Internet Archive copy of https://app.cpcbccr.com/ccr_docs/FINAL-REPORT_AQI_.pdf; cpcb.nic.in and the CPCB mirror return an HTML wall to automated access).
- Breakpoints: Table 3.11 equals `tables/cpcb-naqi.json` for PM10, PM2.5, NO2, O3, CO and SO2.
- Formula (section 3.5): Ip = ((IHI - ILO) / (BHI - BLO)) x (Cp - BLO) + ILO, BHI the breakpoint at or above Cp, BLO the one at or below, and "subtract one from ILO, if ILO is greater than 50". The breakpoints in the table are category ENDS (Poor 120, Very Poor 250), so for PM2.5 150 BLO is 120, ILO 300 and the result is 100/130 x 30 + 300 = 323.08. That is what the code does and what the IES example says, so the earlier reading is confirmed, not just fitted.
- Minimum data (section 3.6): three pollutants with one PM, and 16 hours for a sub-index. Confirmed.
- Severe band: the report lists "Severe (401-500)" with concentrations "430+", "250+" and so on and gives NO formula above the last breakpoint. The Excel sheet it mentions "can be obtained from CPCB" and was not read. The `[VERIFY]` is closed as "no published formula exists": we return 400, Severe, flag `severe-band-formula-unverified`, and never extend the last segment.
- Rounding: the report does not state a rule. Its worked tables print whole-number sub-indices but not the concentrations behind them, so the rule cannot be recovered from them. We keep rounding to the nearest integer (it fits the IES examples 75 and 323). Still unconfirmed by CPCB.
- Ozone: the table footnote says 748 is a one-hour value "for mathematical calculation only"; the code treats O3 as 8 hour means (the table's heading) and does not use 1 hour values.
