# Method card: temperature "now"

- Status: PROVISIONAL. This is the shipping default. The accuracy harness (W2-12, W2-13, BUILD_PLAN P2-10) decides whether it stays; until then the city page marks the number "unvalidated".
- Method ids: `obs-median/1` (two or more stations), `obs-single/1` (one station, flag `single-station`), `model-fill/<source>` (no station passed, flag `modelled`). Code: `web/src/lib/data/fusion/temp-now.ts`, QC in `web/src/lib/data/qc/temp.ts`.
- The owner's intent: the mean of reliable local sources plus standard global sources. How that is met:
  - Local sources are station observations (NEA, NWS, DWD, METAR). They are the "now" number.
  - Global sources are the Open-Meteo models. They are averaged with equal weight (M1) for the hourly forecast. For "now" the best-match model only fills a gap. It is never mixed into a median of stations, because a measured value and a modelled value must never be averaged into one number labelled measured.
- Steps:
  1. QC each record (range, climate range, step, flatline, spatial check against neighbours, 60 minute freshness, future stamps, duplicates). A record that fails is kept for provenance but is not used.
  2. Keep the newest record of each station inside the city's search radius.
  3. Adjust each station to the city's reference elevation with 6.5 K/km when the height difference is over 50 m, and say so in provenance.
  4. Count one physical site once: two sources less than 0.3 km apart collapse to the nearer one (flag `colocated-collapsed`).
  5. Take the median, store it to 0.1 C. The spread (highest minus lowest) is reported; above 3 C the flag is `sources-disagree`.
  6. If no station passes, use the model value for the nearest hour and label it `modelled`. If there is no model either, there is no number.
- Why the median and not the mean: one faulty or sheltered station moves a mean of five by a fifth of its error and a median not at all. With two stations the median is their mean, so nothing is lost. The cost: the median ignores real information from a station that is simply different (an airport against the urban core). That bias is measured by the harness, not assumed.
- Why a 60 minute limit for everyone: "now" has one rule the page can state. DWD Berlin reads 40 to 100 minutes old, so Berlin often leans on the airport METAR (decision in `docs/DATA_SOURCES.md`, Decisions).
- What would change it: a lower MAE on the held-out period, and no worse bias on hot extremes (observation at or above the city's 95th percentile) than the baseline model, per the rule written before the results in P2-10. Ties go to the simpler method.
- Tests: `fusion/temp-now.test.ts` (unit rules), `fusion/temp-method.test.ts` (the four anchor cities on recorded fixtures).
