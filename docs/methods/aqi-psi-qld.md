# Method card: Singapore PSI bands and Queensland categories

- PSI (`web/src/lib/aqi/psi.ts`): category bands only (0-100, 101-200, 201-300, over 300), from the NEA haze poster, read 2026-11-26. The sub-index breakpoint table was not found on a reachable NEA page. No PSI calculator exists. Still [VERIFY]. Also stated by NEA: the NO2 sub-index is reported only above 1130 ug/m3 (1 h).
- Queensland (`qld.ts`, `tables/au-qld-categories.json`): Good, Fair, Poor, Very Poor, Extremely Poor from the qld.gov.au categories page, read 2026-11-26. Only Queensland was read; NSW and Victoria are still [VERIFY]. Gas rows are in ppm and need unit conversion by the caller.
