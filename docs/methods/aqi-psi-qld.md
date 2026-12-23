# Method card: Singapore PSI, Queensland and New South Wales categories

Status: calculators and tables exist and are tested; none is shown on a page yet. The site's headline is the US AQI.

## Singapore PSI

- Method id: `sg-psi/2014-03`. Code: `web/src/lib/aqi/psi.ts`. Table: `tables/sg-psi-breakpoints.json`.
- Source: NEA, "Computation of the Pollutant Standards Index (PSI)", last updated March 2014, 2 pages (http://www.haze.gov.sg/docs/default-source/faq/computation-of-the-pollutant-standards-index-%28psi%29.pdf; read from the Internet Archive copy, 2026-12-23). The NEA page is the PSI page linked from nea.gov.sg.
- Steps: each pollutant has a segmented linear function from its concentration to a 0 to 500 sub-index through the breakpoints in the table (index 0, 50, 100, 200, 300, 400, 500). Overall PSI is the highest sub-index.
- Breakpoints (24 h PM2.5, 24 h PM10, 24 h SO2 in ug/m3, 8 h CO in mg/m3, 8 h O3 in ug/m3, 1 h NO2 in ug/m3): see the table file; the worked example in the document (40 ug/m3 PM2.5 gives 82.56, printed 83) is a test. Every breakpoint is a test too.
- Rules the document states: when 8 h ozone is over 785 ug/m3 the sub-index uses the 1 h value; the NO2 sub-index is reported only when the 1 h value is at least 1130 ug/m3 (index 200).
- Rounding: to the nearest integer (the worked example). The document says nothing else about rounding.
- What the document does NOT say, and the code therefore does not invent: how many hours of data a 24 h or 8 h average needs, what happens above the last breakpoint, and the minimum pollutants for an overall value. The caller supplies averages. Above the table the sub-index is 500 flagged `above-table-range`; a partial set of pollutants is flagged `partial-pollutants`.
- Category bands (`psiBand`) are from the NEA haze poster, read 2026-11-26: 0-100, 101-200, 201-300, over 300.

## Queensland

- `qld.ts`, `tables/au-qld-categories.json`: Good, Fair, Poor, Very Poor, Extremely Poor from the qld.gov.au categories page, read 2026-11-26. A value equal to an upper bound is in the lower category. Gas rows are in ppm and need unit conversion by the caller.

## New South Wales

- `nsw.ts`, `tables/au-nsw-categories.json`: the same five names; hourly and 24 h particle rows, ozone 1 h and 8 h, nitrogen dioxide, carbon monoxide and sulphur dioxide, from https://www.airquality.nsw.gov.au/health-advice/air-quality-categories (Internet Archive copy, 2026-12-23; the live page refused automated access). Visibility is on the page and not used.
- Units are as printed: pphm (0.01 ppm) for ozone, nitrogen dioxide and sulphur dioxide, ppm for carbon monoxide, ug/m3 for particles.
- A value on an edge is in the HIGHER category (the page prints "<6.7" then "6.7-10.0"). That is the opposite of Queensland's rule. Where the printed ranges leave a gap (NO2 "5.37-8" then "8.1-12") a value in the gap takes the higher category.
- The numbers differ from Queensland's (hourly PM2.5 Good is under 25 in NSW, under 12.5 in Queensland), so the two tables are never mixed. A site's category is its worst pollutant's.

## Victoria

- Not done. The EPA Victoria category page (epa.vic.gov.au, "calculate air quality categories") returned no table to automated access on 2026-12-23, and the enHealth PM2.5 document could not be fetched. No Victorian number is written down.
