# Release checklist

A box is ticked only when its line links to proof: a passing CI run, a merged pull request or a posted result. Never from memory. Date and initial every tick. Owner of every line: Ayan.

## Run against `main`, 2026-12-30 (commit 1048d0e)

Nothing is ticked yet: a person ticks after reading the proof. Lines 1, 2 and 6 have proof ready to read. Lines 3, 5, 7, 8 and 11 have partial proof. Lines 4, 9 and 10 have none.

The hourly snapshot job failed twice on 2026-12-30 (504, over the 60 s function limit). A fix is in 1048d0e and has no passing run yet: [last run](https://github.com/AnayDhawan/WeatherWarden/actions/runs/52757140892).

## Lines

- [ ] **1. Build and tests:** tsc, lint, unit tests, build, `sync:check`, `size` (city first load within 201 kB), `check-rebrand.sh`, secret scan. Proof: [CI run](https://github.com/AnayDhawan/WeatherWarden/actions/runs/52757049260). There is no licence check in CI yet.
- [ ] **2. Budgets:** Lighthouse on home, cities, dashboard, a city and a ward. Proof: [Lighthouse run](https://github.com/AnayDhawan/WeatherWarden/actions/runs/52757049312).
- [ ] **3. Accessibility:** axe and keyboard in both themes (`web/e2e/a11y.test.mjs`, not run by CI), screen reader pass (#78). Proof: none posted for this release; #78 is not done.
- [ ] **4. Devices:** cross-browser and device QA (#77), usability rounds (#80). Proof: none.
- [ ] **5. Performance:** frame time, 30 minute memory, hidden tab (#81). Proof: [note](qa/performance-2026-12-30.md). The 4x slowdown figure and a real phone are still open.
- [ ] **6. Failure drills:** every source killed in turn, then all of them. Proof: `web/src/lib/data/snapshot/drills.test.ts`, passing in the [CI run](https://github.com/AnayDhawan/WeatherWarden/actions/runs/52757049260).
- [ ] **7. Privacy:** location never stored or logged, no secret in the client bundle (#84). Proof: the key name check is in the CI run above; `web/src/lib/privacy.test.ts` needs its CI link once merged.
- [ ] **8. API:** contract and load test (#83). Proof: `v1.test.ts` is in the CI run above; `load.test.ts` needs its CI link once merged.
- [ ] **9. Honesty:** every number has a data date and a state label, no placeholder copy left. Proof: none. The About page still has a placeholder contact.
- [ ] **10. Demo:** three offline runs and the backup video (#85, done last). Proof: none.
- [ ] **11. Docs:** recipes followed on a clean machine (#86). Proof: setup steps followed from a fresh clone on one Mac; the Home Assistant recipe (#112) and the MCP setup in a real client are not run.

## If a release gate is at risk

Only then, apply the cut line (`docs/BUILD_PLAN.md`, P9-07), in this order: heat shimmer, fog, WebM clip, PWA offline snapshot, wave-1 scene for Berlin. Never cut: accuracy labels, provenance, raw air quality values, quality control, rain, snow and wind scenes for the reference cities.
