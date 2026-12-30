# Performance, 2026-12-30 (#81)

Machine: MacBook with Apple M2, 8 GB. Headless Chrome, 1280 by 800, against https://weather-warden.vercel.app, night theme. Script: `web/scripts/perf-browser.mjs`.

| City | Frame p95, 1x (budget 3 ms) | Frame p95, 4x slowdown (budget 8 ms) | Hidden tab, share of one core |
|---|---|---|---|
| mumbai | 0.5 to 2.6 ms, pass | 1.7 to 1.8 ms, not trusted | 0.3 to 1.8% |
| new-york-city | 0.4 to 2.1 ms, pass | 1.2 to 1.8 ms, not trusted | 0.7 to 1.9% |
| singapore | 2.0 to 2.2 ms, pass | 1.2 to 1.4 ms, not trusted | 1.3 to 2.3% |
| berlin | 0.4 to 0.5 ms, pass | 0.2 to 0.3 ms, not trusted | 1.1 to 2.0% |

Memory soak, mumbai, 30 minutes: heap 5.2 MB to 5.3 MB, up 1.8% (budget 10%), pass.

## What these numbers do not show

- **4x slowdown.** It came out lower than 1x on every run, so it is not a measurement. Chrome's throttle does slow a plain loop four times on this machine. A likely cause is the processor running slowly between short frames at 1x, which was not proven. Measure this on another machine.
- **Run to run spread.** The 1x figures vary widely between runs, so read them as "under budget", not as a value.
- **Hidden tab.** Headless Chrome does not hide tabs, so the page was told it is hidden.
- **Not done:** reduced motion by eye, and a low-end phone.

The other half of the check, `npm run perf` (no browser), passed for every state of every city.
