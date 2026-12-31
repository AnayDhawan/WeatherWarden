# weatherwarden — BUILD_PLAN (site only)

Version: v1 · written 2026-11-25 · status: **CONFIRMED by owner 2026-11-25. Defaults in §9 are locked. Start at P0.**
Lives at: `weatherwarden/docs/BUILD_PLAN.md` (owner drops it in; CC edits only the tick boxes, the tracker and `[V✓]/[VERIFY]` tags, never the decisions)
Audience: Claude Code (CC) working in this repository.
Companion docs CC must read first: `CLAUDE.md`, `docs/DEV_SETUP.md`, `docs/DATA_SOURCES.md`, the private planning notes (repo map, copy map, rebrand notes), and the scenery notes inside `brand/`.

Tags used below
- `[V✓]` checked against a primary or official page on 2026-11-25 (links in Appendix A).
- `[VERIFY]` not checked yet. CC checks it before writing code or copy that depends on it, and records the result in `docs/DATA_SOURCES.md`.
- `[PROPOSED]` a number or choice that is a starting point. Tune it, record why.
- `[DECIDE@D20]` deliberately postponed by the owner until D20.

---

## Progress tracker (CC keeps this current)

**Tick rule.** Change `[ ]` to `[x]` and append ` — YYYY-MM-DD` only when (a) that item's "done when" is true, (b) the checks (`npm test`, `npm run build`, `npm run sync:check`, `npm run size`, plus any phase-specific check) ran green **in this session**, and (c) you added one line to `docs/BUILD_STATUS.md` → Done log with the evidence (command + result + files touched). Partial work stays unticked; note what is left in BUILD_STATUS. A phase box below is ticked only after every task box inside the phase and its PHASE GATE box are ticked. A gate box (G0/G1/G2) is ticked only after the phases it names are ticked and the owner-visible check passes. Never tick on someone else's behalf, never tick to "look done".

**Gates**
- [ ] G0 (target D5) — anchor-city adapters + QC with fixtures; scene engine draws a static city
- [ ] G1 (target D20) — P1–P4 core pass; Mumbai + NYC scenes (both backgrounds each) show the correct city-time sky; budgets pass; `/accuracy` shows real numbers
- [ ] G2 (target D26) — Singapore + Berlin scenes; share PNG + WebM; PWA; API; MCP; P9 release checklist green

**Phases**
- [x] P0 — Orient and trim — 2026-11-26
- [x] P1 — Data foundation — 2026-11-26
- [ ] P2 — Temperature accuracy program
- [ ] P3 — AQI accuracy program
- [ ] P4 — Validation harness, accuracy page, CI gates
- [ ] P5 - Scene engine (incl. seasons): reopened 2026-11-28 by the one-illustration plan (P5-01, P5-04, P5-07, P5-08, P5-12, P5-13 revised, P5-15 removed); earlier work ticked 2026-11-26
- [ ] P6 — Live weather → scene — reopened 2026-11-27: code stays, goes behind a flag default off (P6-08); earlier work ticked 2026-11-26
- [ ] P7 - City scenes: 16 scenes, one 16:9 scene per city (320 x 180), rebuilt as code from the 16 approved illustrations (scene rebuild prompt, private)
- [ ] P8 — Site integration
- [ ] P9 — Hardening and release gates
- [ ] P10 — After D20 (first commit, scheduler, accounts, map, weekly drops) — only when the owner triggers

---

## Scope change 2026-11-27 (owner), updated 2026-11-28

Recorded in the decision log (private) and `docs/BUILD_STATUS.md`. It replaces the parts of P5, P6, P7 and section 3 named below; everything else stands. The hard rules of section 0 still apply.

1. **Scenes:** one 16:9 scene per city, 320 x 180 cells, 16 cities (roster set 2026-11-28). Each is the TypeScript port of the drawing program of the city's approved illustration (`design/scenes/illustrations/`, programs in `source/`). The PNGs are reference only: never shipped, never imported, never traced, never sampled; the port targets the same picture, not the same bytes. Order: New York City, Mumbai (Phase A), then the other 14 (Phase B, after the owner approves the Phase A sheets). A city box is ticked only when its scene passes. Method: the scene spec (private).
2. **No images in the page:** the scene is drawn in code from sprite and config data. No image files, GIFs or video for backgrounds (this removes the poster PNG and the atlas PNG; contact sheets in `_shots/` are dev-only and never shipped).
3. **No weather in v1:** rain, snow, fog, wind, thunder, heat shimmer and the live weather-to-scene mapping sit behind a flag `scenes.weather`, default off. Seasons sit behind `scenes.seasons`, default off (owner may re-enable). Code and tests are kept and keep passing. Scenes need no API and no snapshot.
4. **Time of day from the city's local time,** computed locally from the sun's altitude (lat/lon from config, date and the IANA zone, `web/src/lib/heat/solar.ts`, NOAA equations). No API, no new dependency. The look is a palette function of the sun: `phaseMix(altitudeDeg, rising)` returns four weights (night, dawn, day, dusk) that sum to 1, and the scene and the CSS poster both use it, so the swap from poster to scene never flashes. Sun and moon follow fixed per-city cells along a curve, stars appear at night. Updated about once a minute. The site day/night theme toggle never changes the scene. The poster-first LCP rule stays (inline CSS sky, scene chunk lazy after first paint). The text scrim stays and the contrast gate must pass at midday, midnight and both twilights.
5. **No variants:** one scene per city. The `cityBackground` setting and the random pick are removed.
6. **Gate change:** the "24 states x 2 themes" gate is replaced by time-of-day checks (night, dawn, day, dusk, transitions, sun and moon positions, polar cases) for every scene. Perf budgets stay.
7. **Unchanged:** P8 and the website redesign (owner does the design pass at the end; no UI polish now). P8-05 is unchanged (no `cityBackground` setting). While the weather flag is off, the weather-state checks in P9-05 are skipped, not failed.

Tracks: Track B finishes the 16 scenes. Track A continues P2 to P4 in parallel.

---

## Run mode: autonomous and long-running

The owner is busy with olympiad prep this month and has set aside a large token budget for weatherwarden. So:

1. **Do not wait for the owner between phases.** Finish a phase → tick it → write BUILD_STATUS → start the next. D-dates are deadlines, not start dates; being ahead is good.
2. **Questions never block work.** Write each one under "Questions-with-defaults" in BUILD_STATUS with the default you used, then continue. Stop and wait only for: (a) a conflict with a §0 hard rule, (b) an irreversible or destructive action, (c) something only the owner can supply (API keys, accounts, decisions marked `[DECIDE@D20]`), (d) a `[HUMAN]` review item (park it, keep working elsewhere), (e) a licence blocker with no safe alternative.
3. **Session start:** read `CLAUDE.md`, this file's tracker, `docs/BUILD_STATUS.md`; resume at the first unticked task. **Session end, and roughly hourly while working:** update BUILD_STATUS (Current, Done log, Blockers).
4. **Use the budget on verification, not volume.** Re-run tests, open rendered images and look at them, cross-check numbers against the cited sources, write the failing test first. Do not pad code or docs.
5. **Parallel work:** Track A (data) and Track B (scenes) touch different directories (§4.4) and may run as separate subagents. No git worktrees or branches (git writes). Merge by directory ownership, not by git.
6. **Context hygiene:** large outputs go to files; prefer scripts over repeated manual steps; keep BUILD_STATUS current so a fresh session loses nothing.
7. **If blocked:** note the blocker, pick the next unblocked task from the tracker, keep going.

### HUMAN tasks (owner does these; CC lists them in BUILD_STATUS and develops against fixtures meanwhile)
- Create free API keys: OpenAQ, AirNow, data.gov.sg (optional, raises limits). Owner puts them in `web/.env.local`; CC never asks for key values in chat, never prints them, never writes them to a tracked file. Contact string for the NWS User-Agent goes in env var `WW_CONTACT` in `.env.local`, not in code.
- A local-person glance at each city scene before it is called done.
- Landmark swaps, if the team wants different ones.
- The `[DECIDE@D20]` items: scheduler, accounts provider, map, first commit.
- Live-network smoke tests are skipped (not failed) when a key is missing.


## 0. Hard rules (apply to every task, every phase)

1. **No git writes.** Never run `git init/add/commit/push/tag/stash/reset/checkout` or touch `.git`. Read-only git (`status`, `log`, `diff`) is fine.
2. **Nothing is committed before D20.** Until then everything is local files.
3. **No public deploy before D20.** Local dev server and local builds only, unless the owner says otherwise in chat.
4. **UCIP repo is read-only.** If you ever read it, record `git status --porcelain` before and after; they must match.
5. **No secrets in files, logs, screenshots or chat.** API keys live only in `web/.env.local` (git-ignored) and are listed by name in `web/.env.example`. Keys are used server-side only, never shipped to the browser.
6. **No invented data.** Every number shown to a user comes from a source or a test fixture, carries provenance, and has a data date. No hardcoded figures in copy (see claims linter, P4). Unknown copy: `Placeholder: final copy not written yet.`
7. **Dependencies: ask before adding.** Default is zero new runtime dependencies on the client. Pre-approved dev-only tools: `vitest`, `@playwright/test`, `@axe-core/playwright`, `@lhci/cli`, `size-limit` (or equivalent). Server-only runtime deps (schema validation, MCP SDK) need a one-line justification in `docs/DEV_SETUP.md`. No canvas/game/animation/state libraries on the client.
8. **Respect licences.** Each data adapter declares `license`, `attribution`, `commercialUse`, `redistribution`. Build fails if any is missing. Never scrape a site whose terms forbid it (see Australia, §6).
9. **`web/` is the Vercel root.** Nothing in `web/` may read `../`. Use `npm run sync` / `sync:check` for `brand/` and `config/`. Validation code lives in `eval/` (not deployed) and publishes results into `web/generated/` via sync.
10. **Scope is site only.** See §1 for the out-of-scope list. If a task seems to need an out-of-scope thing, stop and write it under "Questions" in `docs/BUILD_STATUS.md`.

### How CC works through this plan
- One phase at a time, in the order of §2 gates (tracks A and B may run in parallel). Create a task per line item; tick boxes per the **Tick rule** above.
- Keep `docs/BUILD_STATUS.md` current: phase, task id, status, date, blockers, open questions. That file is the memory between sessions.
- Calculation code (AQI, WBGT, fusion, QC) is **test-first**: write the fixtures and tests from §8 and from the cited sources, then the code.
- After every phase run: `npm test`, `npm run build`, `npm run sync:check`, size check. All must pass.
- Visual work: render a contact-sheet PNG, **open it and look at it yourself**, fix what is wrong, then show the owner. Do not hand over unseen art.
- Every question to the owner: batch them into one list, with a default you will use if unanswered.

---

## 1. Scope

### In (site only, lightweight)
- Next.js site in `web/`: home, city pages (16 city scenes), ward pages `/[city]/[ward]`, `/scenes` preview, `/accuracy`, `/sources`, `/design`.
- Live weather, air quality and heat-stress numbers with **strong accuracy engineering** (P2–P4).
- Per-city **pixel scenes** (one 16:9 scene per city, 16 total, 320 x 180 cells), drawn in code from ported drawing programs, time of day from the city's local sun. Live weather effects are built but off by default in v1 (P5 to P7).
- Ward cards as **share artifacts only** (image + link preview), not a UI element on pages.
- Share image (PNG) and a short looping clip (WebM) of the scene.
- GPS → nearest ward (P8). Device-only settings (P8). PWA install + offline last-good snapshot (P8).
- Public JSON API and a small MCP server on top of the same snapshots (P8).
- Accounts, scheduler and map decision after D20 (P10).

### Out (do not build, do not scaffold, remove stale mentions)
Mobile apps (Android, iOS, Capacitor), Chrome extension, WhatsApp/voice agents, 3D tiles / God's-Eye-View-style globe, MapLibre or any tile map **before D20**, DuckDB-WASM console, Supabase or any database **before D20**, user tracking beyond Vercel Analytics.

The macOS desktop app (Tauri) was planned as Phase 3 (owner, 2026-12-19) and dropped on 2026-12-31 (owner). Ward level modelling and a solar physics layer take its place.

### Locked decisions (from the owner)
| Topic | Decision |
|---|---|
| Name / tagline | `WeatherWarden` (lowercase `weatherwarden` in URLs, repos and package names) / "E2E Worldwide Weather Data." |
| Domain | `weather-warden.vercel.app` |
| Fonts | Jersey 10 (headings, wordmark, graphics), JetBrains Mono (page content, UI) |
| Palette | Teal #0EA5B3, Emerald #22C55E, Charcoal #111827, Off-white #FAFAFA. Risk colours only on AQI/heat badges |
| Calendar | D0 is the plan's day zero; D20 is the first day a commit is allowed |
| AQI headline | **One standardized method for every city** (default US AQI, §4.3). Local national indices are opt-in in settings |
| Settings | Saved on device until D20. Accounts come after D20 for researcher/dev features and personalisation |
| Location | GPS → nearest ward inside the 16 cities. Outside them: "not covered", offer nearest city |
| Map | `[DECIDE@D20]`. Until then ward pick = list/search + GPS snap |
| Refresh / scheduler | `[DECIDE@D20]`. Until then cached server routes, no cron |
| Temperature method | Not final. Shipping default = per-city mean of reliable local + global sources; the harness decides (P2/P4) |
| Open-Meteo | Free tier, attribution shown, site stays non-commercial. If that changes, buy the commercial licence first |

---

## 2. Timeline and gates (days relative to D0)

Today is Nov 25 (D−5). Everything before D20 is local-only.

| Gate | When | Must be true |
|---|---|---|
| **G0** | D5 | P0 done. Adapters + QC working for the four anchor cities (Singapore, Berlin, NYC, Mumbai) with recorded fixtures. Scene engine draws a static city. |
| **G1** | **D20, first commit day** | Data core + temp/AQI pipeline + harness MVP pass tests. Scene engine + **Mumbai and NYC reference scenes** react to mock weather in all states. Budgets pass. `/accuracy` renders with real numbers for cities that have ground truth. |
| **G2** | D26 | Wave-1 scenes done (Singapore, Berlin + the two references). Share PNG + WebM. PWA, API, MCP working. Release checklist (P9) green. |
| **Drops** | after D26, weekly | Remaining 11 city scenes, one or two per week (§6 order). |

Two tracks can run in parallel (separate agent seats, separate directories):
- **Track A, data accuracy:** P1 → P2 → P3 → P4.
- **Track B, scenes:** P5 → P6 → P7.
- Join point: P8 (integration) once both tracks have a `CitySnapshot` and a working engine.

---

## 3. Budgets (hard, CI-enforced) `[PROPOSED]`

Light means light. These are failing checks, not wishes.

| Budget | Limit |
|---|---|
| City route first-load JS (gzip) | ≤ framework floor + 20 kB = **201 kB**, **excluding** the lazy scene chunk. Floor = `/about` first-load JS, 180.8 kB gzip on Next 16 + React 19 (measured 2026-11-26, `@vercel/analytics` deferred to idle). The earlier 150 kB was a guess that the framework alone already exceeds. Owner decision, BUILD_STATUS Q11 |
| Scene engine plus draw kit chunk (gzip) | <= 25 kB, dynamic import, loads after first paint |
| Per-city scene chunk (draw program, config, sprites; no image data of any kind) | <= 40 kB gzip, lazy, only the visited city loads. Bake time [PROPOSED]: <= 40 ms desktop, <= 120 ms mobile preset (`npm run perf`); if over, make the draw ops cheaper, never ship bitmaps |
| `CitySnapshot` JSON | ≤ 6 kB gzip per city |
| Fonts | ≤ 70 kB total (subset woff2), `font-display: swap`, preload only the one used above the fold |
| Web vitals (Lighthouse mobile preset) | LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 |
| Scene runtime | 30 fps cap; ≤ 3 ms/frame desktop, ≤ 8 ms/frame under 4× CPU throttle; paused when tab hidden or scene off-screen |
| Particles | weather only (flag off in v1): rain ≤ 120, snow ≤ 100, leaves/dust ≤ 24 (halve on mobile tier) |
| Idle cost | no timers or rAF when scene paused; the scene clock updates the sky about once a minute; no snapshot poll from the scene (flag off) |
| Memory | heap stable (±10 %) after 30 min on a city page |
| Dependencies | zero new client runtime deps |

CC adds `npm run size` and `npm run perf` and wires them into the test gate. A failing budget blocks the phase.

---

## 4. Architecture (site only)

### 4.1 Data flow
```
sources (server only) → adapters → QC → fusion → CitySnapshot (JSON) → cached route → page + scene + API + MCP
                                              ↘ provenance + uncertainty ↗
eval/ (offline): ground truth + archived forecasts → metrics → web/generated/accuracy/*.json → /accuracy
```
- **One source of truth.** The page text, badges and the scene all read the same `CitySnapshot`. The scene makes **no extra data call**.
- **Pull-through cache** until D20: `GET /api/v1/city/[slug]` (server route) fetches sources on cache miss, caches 10–15 min at the edge with stale-while-revalidate. No cron. `[DECIDE@D20]` for a scheduler (Vercel Hobby cron is once per day, per Vercel docs `[V✓]`; a GitHub Actions schedule is the free alternative once the repo exists).
- Server-only keys: OpenAQ, AirNow, data.gov.sg, NWS User-Agent contact. OpenAQ's own FAQ says client apps with many users will exceed rate limits, so all calls go through our cache `[V✓]`.
- Stale handling: if a source fails, serve last good with its age; after a per-source stale limit, drop it from fusion and say so in provenance. If everything fails: "no live data" — never fake a number.

### 4.2 `CitySnapshot` (v1) `[PROPOSED]`
```ts
type CitySnapshot = {
  schema: 1; city: string; asOf: string /* ISO UTC */; generatedAt: string; tz: string;
  now: { tempC: number; feelsC?: number; rhPct?: number; windKmh: number; gustKmh?: number; windDirDeg: number;
         precipMmH?: number; code: number /* WMO */; isDay: boolean; sunrise: string; sunset: string;
         condition: SceneCondition;         // derived once, in the data layer (§P2-08)
         temp: { n: number; spreadC: number; ageMin: number; method: string; flags: string[];
                 nearestStationKm?: number /* absent when modelled */ };
         basis?: { temp: 'observed' | 'modelled'; wind: 'observed' | 'modelled'; rh?: 'observed' | 'modelled' } };  // added 2026-12-23 (W1-22, QW4)
  hourly: Array<{ t: string; tempC: number; code: number; precipProb?: number; windKmh: number;
                  tempLo?: number; tempHi?: number /* 80% band from harness */ }>;
  daily: Array<{ date: string; hiC: number; loC: number; code: number }>;
  aq: { pm25?: number; pm10?: number; o3?: number; no2?: number; so2?: number; co?: number; // raw, units fixed
        stationsUsed: number; nearestStationKm?: number; ageMin: number; kind: 'observed' | 'modelled' | 'none';
        usAqi?: { value: number; band: string; pollutant: string; method: string };
        local?: { scale: string; value: number; band: string; method: string } };
  wbgt?: { sunC: number; shadeC: number; band: string; method: string; kind: 'estimated' | 'observed' };
  uv?: number;
  provenance: Array<{ id: string; role: string; license: string; attribution: string; fetchedAt: string; ok: boolean }>;
  accuracy?: { ref: string };               // pointer to eval output for this city
};
```
Every field has a unit in its name or a comment. Time is stored in UTC; display uses the city IANA tz.

### 4.3 AQI standard (the owner's "one standardized method")
- **Headline for every city = US AQI**, computed by us from aggregated raw concentrations with the **2024 PM2.5 breakpoints** (effective May 6, 2024) `[V✓]` and **NowCast** for real-time PM `[V✓]`. Reason: free, widely implemented, one scale makes cities comparable. Owner can swap the standard at any time; it is a single config value (`AQI_STANDARD`).
- Local indices (CPCB NAQI, EAQI, DAQI, PSI, state scales) are computed by us too and exposed through **settings**, never as the default.
- **Raw concentrations are always stored and always visible.** Never display an index without the raw value and averaging window behind it.
- City value = robust aggregate (median) of quality-checked stations inside the city radius; settings can pick one source instead of the blend. A source picker only lists sources we can legally and technically reach for free.

### 4.4 Directory map `[PROPOSED]`
```
web/lib/data/sources/     one adapter per source (+ recorded fixtures in __fixtures__)
web/lib/data/qc/          range, step, flatline, spatial, freshness, unit checks
web/lib/data/fusion/      temp + AQ aggregation, condition derivation
web/lib/aqi/              breakpoint tables (versioned), NowCast, index calculators
web/lib/heat/             WBGT (Liljegren), feels-like
web/lib/locate/           GPS → ward (server), rounding
web/lib/settings/         SettingsStore interface (local now, account sync later)
web/scenes/engine/        renderer, layers, particles, palette, tiers
web/scenes/state/         WMO → SceneState mapping, hysteresis
web/scenes/cities/<slug>/ scene.config.ts + sprites/*.pix  (design/ owns art; synced)
web/app/api/v1/…          public JSON API
web/app/mcp/…             MCP server
eval/                     hindcast + forward verification harness (not deployed)
scripts/scenes/           sprite build, contact sheets, state matrix renders
```

---

## 5. Phases

### P0 — Orient and trim (D0–D1)
- [x] P0-01 Create `docs/BUILD_STATUS.md` (sections: Current, Done log, Questions-with-defaults, HUMAN tasks, Blockers). Add a short block to `CLAUDE.md`: "Read `docs/BUILD_PLAN.md` and `docs/BUILD_STATUS.md` at the start of every session; resume at the first unticked task; tick boxes per the rule in BUILD_PLAN; hard rules of §0 apply." This is how later sessions stay on the plan. — 2026-11-26
- [x] P0-02 Read all companion docs. Run `npm test && npm run build && npm run sync:check`; record the baseline in `BUILD_STATUS.md`. — 2026-11-26
- [x] P0-03 Remove or mark **out-of-scope** mentions (mobile, Tauri, extension, WhatsApp, voice, 3D globe, map, Supabase, DuckDB console) from `CLAUDE.md` and `docs/*` where they read as current work. Park, don't delete, anything the owner may want later. Reword any README/privacy line that says "no accounts ever" to "no accounts before D20" `[PROPOSED]`. — 2026-11-26
- [x] P0-04 Add the decision log (private) with the locked decisions of §1 and an empty "open" list. — 2026-11-26
- [x] P0-05 Create `eval/`, `scripts/scenes/`, and the empty directory map of §4.4. Add `npm run size`, `npm run perf` stubs. — 2026-11-26
- [x] **PHASE GATE — done when:** baseline green, scope trimmed, status file exists. — 2026-11-26

### P1 — Data foundation (D1–D6) — Track A
- [x] P1-01 City registry for all 15 scene entries (13 plan entries; Australia = Sydney, Melbourne, Brisbane; roster later changed, see P1-01b): id, name, lat/lon, elevation m `[VERIFY]`, tz, default units, ward unit, radius for station search, languages. — 2026-11-26
- [x] P1-01b Roster change 2026-11-28 (owner): the site's cities are the 16 approved illustrations. `brisbane` removed. `rio-de-janeiro` (seed 14) and `mcmurdo-antarctica` (seed 16) added, wave 4 `[PROPOSED]`. Reference points from Open-Meteo geocoding; `elevation_dem_m` left out until the elevation API can be reached. METAR: SBGL, SBRJ, NZCM verified 2026-11-28. — 2026-11-28
- [x] P1-02 Source registry (`docs/DATA_SOURCES.md` + typed `sources.ts`): id, what it gives, auth, rate limit, update cadence, timestamp semantics (instantaneous vs hour-ending vs backward-averaged), `license/attribution/commercialUse/redistribution`, stale limit, failure behaviour. Seed with §7. — 2026-11-26
- [x] P1-03 Adapter interface + contract tests. Every adapter returns normalised records with unit, timestamp (UTC), station id/location/elevation, quality flags, source id. **No network in CI**: record real responses once into fixtures, replay in tests. — 2026-11-26
- [x] P1-04 Adapters, in this order: Open-Meteo forecast (multi-model) → Open-Meteo air quality → NEA/data.gov.sg → DWD → NWS + AirNow → OpenAQ → CPCB via data.gov.in → DEFRA UK-AIR → rest per wave. Each with its attribution wired to `/sources` and the footer. — 2026-11-26
- [x] P1-05 Cache layer + stale-while-revalidate + per-source circuit breaker + per-source request budget (Open-Meteo free tier is under 10,000 calls/day, 5,000/hour, 600/min `[V✓]`; count weighted calls, check how Open-Meteo weights them `[VERIFY]`). — 2026-11-26
- [x] P1-06 `CitySnapshot` schema + validator + `/api/v1/city/[slug]`. — 2026-11-26
- [x] P1-07 Timestamp test suite: DST days, hour-ending vs instant, tz per city, midnight rollover. **Time misalignment is the most common silent accuracy bug; test it explicitly.** — 2026-11-26
- [x] **PHASE GATE — done when:** four anchor cities return a valid snapshot from fixtures and (locally) from live sources; licence check passes; no key reaches the client bundle (test greps the build output). — 2026-11-26

### P2 — Temperature accuracy program (D3–D18) — Track A
Goal: the temperature a user sees is the best we can honestly produce, with a stated error.

**Three products, kept separate:** (a) *now*, (b) hourly forecast 0–72 h, (c) daily hi/lo. Derived: feels-like, WBGT.

**Sources, by layer**
1. *Global models* via Open-Meteo `models=` list (e.g. ECMWF IFS, GFS/HRRR, DWD ICON, Météo-France, UKMO, JMA, GEM, MET Norway — exact ids `[VERIFY]` against Open-Meteo docs `[V✓ models exist]`) plus `best_match` as the baseline to beat.
2. *Local/national* observations and forecasts per city (§6/§7): NEA, DWD, NWS, Met Office, IMD and others as licences allow.
3. *Reanalysis* (ERA5 via Open-Meteo archive) for hindcast only. Never shown as "now".

**Tasks**
- [ ] P2-01 **Station selection per city**: config lists reference stations with type (airport / urban / rural), elevation, distance to centre. Airport vs urban-core bias is documented per city.
- [x] P2-02 **QC** (all thresholds `[PROPOSED]`, tuned in P4): range (global −90…60 °C, city monthly plausible bounds), step (jump > 5 °C in 10 min = suspect), flatline (identical ≥ 3 h), spatial consistency (> 4 °C from the median of ≥ 3 neighbours), freshness (> 60 min old = stale, dropped from *now*), unit check (K / °F), dedupe. Cross-field sanity: snow code with temp > 5 °C, thunderstorm with 100 % clear sky, negative precipitation → flag and ignore that field. — 2026-11-26
- [x] P2-03 **Elevation handling**: pass city-centre elevation to the API. If |Δz| between a station and the city reference > 50 m, apply a documented lapse-rate adjustment (default 6.5 K/km) and note it in provenance. Matters for Bengaluru and Nairobi. — 2026-11-26
- [x] P2-04 **"Now" temperature**: observation-first. Aggregate QC-passed stations inside the radius (median). Need ≥ 2 independent stations for `n ≥ 2`; if one station, say so. Model analysis only fills gaps and is labelled `modelled`. — 2026-11-26
- [x] P2-05 **Forecast fusion**, candidates (the harness chooses, §P4): — 2026-11-26
  - M0 `best_match` (baseline)
  - M1 equal-weight mean of reliable sources (**shipping default**, matches the owner's intent)
  - M2 median / trimmed mean
  - M3 inverse-error weighting from trailing 30-day MAE per source × city × lead bucket (floor and cap on weights so no source is zeroed or dominant)
  - M4 M3 plus per-source additive bias correction (trailing 14–30 days, by hour of day, shrunk toward 0)
  - **"Reliable"** = QC pass rate ≥ 95 %, fresh, and trailing MAE not worse than 1.5× the best source `[PROPOSED]`. Unreliable sources stay visible in provenance, excluded from the number.
- [ ] P2-06 **Uncertainty**: per city × lead bucket × season, empirical 80 % error band from the harness, shipped as data (`tempLo/tempHi`). UI shows "± x °C typical" derived from it, never hardcoded. Show **spread between sources**; if spread > threshold show "sources disagree".
- [ ] P2-07 **WBGT**: implement the Liljegren method (recommended for outdoor WBGT from standard weather data by Lemke & Kjellstrom 2012; used by the OSHA calculator) `[V✓]`. Inputs: temp, humidity/dew point, wind, pressure, solar radiation (forecast shortwave or clear-sky with cloud adjustment). Output sun and shade values. Fixtures from OSHA's calculator and a reference implementation (`thermofeel` / `pythermalcomfort`), generated offline and cited. Singapore's NEA WBGT network (15-min) is the validation target `[V✓]`; every other city says "estimated, unvalidated" until it has ground truth.
- [x] P2-08 **`condition` derivation (single place)**: from code + observed precipitation. If a station reports precipitation, observation wins; else model code. Impossible-weather guard (snow in Mumbai at 30 °C) → downgrade to overcast, log, set flag. The scene and the weather text both read `condition`; they cannot disagree. — 2026-11-26
- [x] P2-09 **Units + rounding**: store 0.1 °C, display whole degrees; °C/°F per user setting, city default in config; no double rounding. — 2026-11-26
- [ ] P2-10 Decision record `docs/decisions/TEMP_METHOD.md` after the harness runs: method per city or one global, with the numbers that justified it. **Pre-register the decision rule before looking at results:** pick the lowest MAE on the held-out period; reject any method whose bias on hot extremes (obs ≥ city p95) is worse than M0; ties go to the simpler method.
- [ ] **PHASE GATE — done when:** all four anchor cities produce *now* + hourly + daily with bands and flags; M0–M4 implemented and unit-tested on fixtures; QC rules each have a failing-input test.

### P3 — AQI accuracy program (D3–D18) — Track A
Goal: an AQI that is right, explainable, and honest about when it is modelled.

- [x] P3-01 **Store raw first.** Per observation: pollutant, value, **unit**, averaging window, station, timestamp, source. Index values are derived, versioned (`method: "us-aqi/2024-05"`). — 2026-11-26
- [x] P3-02 **Breakpoint tables as data** (`web/lib/aqi/tables/*.json`, versioned, with source URL + date). US AQI PM2.5 (2024) `[V✓]`: — 2026-11-26
  `0–9.0→0–50 · 9.1–35.4→51–100 · 35.5–55.4→101–150 · 55.5–125.4→151–200 · 125.5–225.4→201–300 · ≥225.5→301+` (upper bound of Hazardous 325.4 `[VERIFY]` vs EPA's technical assistance document). Other pollutants and PM10 `[VERIFY]` from the same document.
- [x] P3-03 **NowCast** (PM): 12 hourly values, `w = 1 − (max−min)/max`, floor `w` at 0.5, result `Σ c_i·w^i / Σ w^i` with i = 0 for the current hour `[V✓]`. Validity rule (which of the most recent hours must exist) differs between secondary sources; take it from EPA's technical document `[VERIFY]` and cross-check against EPA's NowCast calculator. — 2026-11-26
- [ ] P3-04 **Local index calculators**, each with its own method card and tests, built after the standard:
  - **CPCB NAQI** (24-h averages, ≥ 16 h of data for a sub-index, overall AQI needs ≥ 3 pollutants incl. PM2.5 or PM10, overall = max sub-index; PM2.5 24-h breakpoints 0–30, 31–60, 61–90, 91–120, 121–250, 250+) `[V✓]`. CPCB said in Nov 2026 that PM readings above 999 µg/m³ are excluded from its calculation and the method is under review `[V✓ news, Nov 10–11 2026]` → our CPCB mode flags "analyser range exceeded" instead of silently capping. Severe-band maths above 250 `[VERIFY]`.
  - **EAQI** (hourly; bands were revised to follow WHO 2021 guidelines, health messages unchanged) `[V✓ existence]`. **Take thresholds only from the current EEA page / ETC HE Report 2024/17, not from older tables.** `[VERIFY]`
  - **UK DAQI**, **Singapore PSI**, Australian state categories (Good/Fair/Poor/Very Poor/Extremely Poor; QLD definitions `[V✓]`), others `[VERIFY]`.
- [x] P3-05 **Source tiers**: — 2026-11-26
  1. Regulatory/official stations (OpenAQ, AirNow, CPCB, UK-AIR, NEA, EEA…).
  2. Aggregators (WAQI/aqicn) — **off by default** until their terms are read `[VERIFY]`.
  3. Low-cost sensors (PurpleAir etc.) — **off for v1.** EPA's correction exists for the US (raw PurpleAir overestimates PM2.5 by about 40 % in most of the US; the correction cut RMSE from 8 to 3 µg/m³) `[V✓]`, but it was built on US data and a later study shows gaps in warm-humid regions `[V✓]`; do not apply it to Indian, Gulf or African cities without local collocation data.
  4. Models (CAMS via Open-Meteo: Europe 0.1° ≈ 11 km, global 0.4° ≈ 45 km 3-hourly `[V✓]`). Regional background only. Never blended silently with stations.
- [x] P3-06 **City aggregation**: median of QC-passed stations inside the radius, hourly. ≥ 2 stations → "n stations"; 1 → "single station"; 0 fresh stations in 3 h → fall back to CAMS and set `kind: 'modelled'` (grey badge, wording "modelled estimate"). Settings can choose a single source. — 2026-11-26
- [x] P3-07 **QC**: range, negatives, flatline (identical ≥ 6 h), spike (> 5× rolling median and > 3σ → flag, don't drop), PM2.5 > 1.1 × PM10 → flag, completeness (≥ 75 % of hours in a 24-h window; CPCB's own minimum is 16 of 24), unit conversion with the **reference temperature/pressure stated per agency** (ppb ↔ µg/m³) `[VERIFY]`, stale limit 3 h. — 2026-11-26
- [x] P3-08 **Health text** is the agency's wording or a neutral paraphrase with a link. CC writes no medical advice of its own. `[VERIFY]` each band's text. — 2026-11-26
- [x] P3-09 **Events**: smoke, dust, Diwali spikes, wildfire → flag in snapshot; never smooth an event away. — 2026-11-26
- [x] P3-10 **AQ forecast** = CAMS only, labelled "forecast, modelled". — 2026-11-26
- [x] **PHASE GATE — done when:** US AQI, NowCast, CPCB, EAQI calculators pass §8 fixtures and property tests (monotonic, continuous at breakpoints, rounding rule documented); every anchor city yields `observed` or an explicit `modelled`/`none`; raw values visible in provenance. — 2026-12-23

### P4 — Validation harness, accuracy page, CI gates (D8–D22) — Track A
- [ ] P4-01 `eval/` CLI: `npm run eval -- --city singapore --from 2026-… --to 2026-…`. Deterministic, seeded, writes `web/generated/accuracy/<city>.json` + CSV.
- [ ] P4-02 **Ground truth per city** (config): temperature stations, AQ stations, WBGT stations (Singapore only at first). Rolling-origin split: weights/bias fitted on days before the test day, never on test data. Hold-out stations for a spatial test where ≥ 4 stations exist.
- [ ] P4-03 **Hindcast data**: Open-Meteo Historical Forecast API (archived forecasts, from 2021–2022 depending on model) and Previous Runs API (fixed lead-time offsets 1–7 days) `[V✓]`; Single Runs API for exact run-by-run tests where useful `[V✓]`. Check each model's availability window per city `[VERIFY]`.
- [ ] P4-04 **Metrics, temperature:** MAE, RMSE, bias; P90 abs error; **hot-extreme bias** (obs ≥ city p95); by lead (0, 3, 6, 12, 24, 48, 72 h), hour-of-day, season; skill vs persistence and vs climatology; 80 % interval coverage. **Metrics, AQ:** MAE/bias/correlation in µg/m³, **band agreement**, **false-"good" rate** (we said good, stations said unhealthy — the dangerous error), station-vs-CAMS comparison. **Metrics, condition:** "is it raining now" hit rate / false alarm vs station precipitation (this is what the scene shows).
- [ ] P4-05 **Minimum sample rule:** no public metric from fewer than 200 paired hours; show "insufficient data". At least 90 days per city where history exists, and at least one extreme-event window (event replay library).
- [ ] P4-06 **`/accuracy` page** + per-city badge ("validated against N stations, 90 days, MAE x °C") — all numbers templated from the JSON. Cities without ground truth show "unvalidated". Method cards linked.
- [ ] P4-07 **Claims linter** (CI): any hardcoded number that should come from data fails the build.
- [ ] P4-08 **CI gates:** unit tests on calculators; contract tests on adapters (fixtures); frozen-fixture eval must reproduce stored metrics within tolerance; schema validation; licence check; size/perf budgets; no secrets in bundle. **Nightly live-network smoke test is non-blocking** and writes a freshness report.
- [ ] P4-09 **Forward verification** (store issued forecast + later observation, rolling accuracy) `[DECIDE@D20]` because it needs a scheduler. Until then the harness replays archived data only.
- [ ] **PHASE GATE — done when:** Singapore, Berlin and NYC have published validation (temp, AQ where available, WBGT in Singapore); temp-method decision recorded; Mumbai marked with whatever ground truth exists or "unvalidated".

### P5 — Scene engine and seasons (D3–D14) — Track B
**Design:** one small canvas at cell resolution, scaled up with `image-rendering: pixelated`. Cell = 6 CSS px (match the brand kit's scenery; if `brand/` says otherwise, follow `brand/`). Desktop shows up to ~320 cells wide; mobile shows a ~66–72-cell window around the city's `focusX`. City page ≈ 72 cells tall, ward banner ≈ 32 cells `[PROPOSED]`.

- [x] P5-01 **Renderer.** Palette-indexed, so day/dawn/dusk/night tint = palette swap or lookup table, not per-pixel filters. Art palette cap: <= 32 slots for the old 320 x 72 strips (BUILD_STATUS Q8), **128 slots per city for 320 x 180 drawn scenes** `[PROPOSED]` (the illustrations use 39 to 115 colours); indices stay in a Uint8 and slots 240 to 244 are reserved. `validate.ts` enforces the cap and `scenes:build` prints the real count per city. **Static layers baked once** (the draw program's output); per frame only the look (palette) changes. - 2026-11-26, cap revised 2026-11-28
- [x] P5-02 **Layers, back to front:** sky → sun/moon → far terrain → landmark skyline → mid ground → foreground (trees, boats, street furniture) → weather particles → weather tint. Night and day share one layout so a theme switch never jumps. — 2026-11-26
- [x] P5-03 **Deterministic**: seeded PRNG (e.g. mulberry32) → same scene every load; tests can freeze time and seed. — 2026-11-26
- [ ] P5-04 **Poster first.** The server renders the poster as an inline CSS gradient from the same ten-band sky arrays the scene uses (no image file), at the city's current local time; **the poster is the LCP element**. The scene chunk (the city's draw program) loads after first paint (`requestIdleCallback`), draws into a canvas that fills the same reserved box, so there is no layout shift and no colour flash. SceneHero shows the scene when the slug has one and the poster otherwise.
- [x] P5-05 **Tiers:** `lite` (static poster + weather icon) and `standard`. Lite is forced by `prefers-reduced-motion`, `navigator.connection.saveData`, low `deviceMemory`, or user setting `animations: auto | on | off`. A runtime monitor drops `standard → lite` if average frame time > 12 ms over 60 frames. — 2026-11-26
- [x] P5-06 **Pause rules:** `document.hidden`, off-screen (IntersectionObserver), setting off. — 2026-11-26
- [x] P5-07 **Accessibility:** canvas `aria-hidden`; one line of text always describes what the scene shows. Text sits on a scrim or solid panel; a Playwright script samples the canvas under each text rect at midday, midnight and both twilights and fails below WCAG AA contrast. Nothing flashes more than 3×/s (WCAG 2.3.1); when weather is enabled, lightning = one slow brighten ≥ 1.5 s, at most one per 5 s.
- [x] P5-08 **Time of day** from the city's local sun (P5-12, P5-13), not from the snapshot. `phaseMix(altitudeDeg, rising)` in `web/src/lib/sky/`: altitude <= -12 is night; -12 to -2 mixes night into twilight (smoothstep); -2 to +10 mixes twilight into day (smoothstep); above +10 is day. Twilight is dawn when the sun is rising, dusk when setting. Polar days and nights work because nothing uses sunrise or sunset times.
- [x] P5-09 **Particles** in typed arrays, pooled, capped per §3. Wind slant/speed from snapshot wind. — 2026-11-26 Weather only: behind `scenes.weather` (P5-14).
- [x] P5-10 **Tests:** PRNG determinism, tier switching, pause/resume, zero allocations per frame in steady state, visual baselines (frozen time + seed). Season tests per P5-11. — 2026-11-26
- [x] P5-11 **Season engine** (the city looks like its real time of year). Input: the city-local date from `tz` and the city's `seasons` config; no extra data call. — 2026-11-26 Behind `scenes.seasons`, default off (P5-14).
  - Seasons are **continuous blend weights, not a switch**: neighbouring profiles crossfade over 14 days (smoothstep). A flora sprite flips variant when the blend crosses a per-instance seeded threshold, so trees change gradually, never all on one day.
  - A season profile may change **how the world looks**: ground/flora/water palette LUTs, flora variant (e.g. leafy / turning / bare / blossom, ≤ 3 variants per sprite, recolour via LUT wherever the shape doesn't change), water tint and wave-row amplitude (rough monsoon sea vs calm), and a seasonal ambient set (counts toward the ≤ 4 ambient cap).
  - **Hard rule: a season never creates weather.** Rain, snow, fog, smog, dust and heat shimmer come only from live data (P6). A snow cap on roofs/trees needs a live snow code or `snow_depth > 0` from the snapshot `[VERIFY Open-Meteo hourly snow_depth]`, never the calendar. A season may be "monsoon" while the sky is clear; the scene then shows clear sky over a lush, rough-sea city.
  - **Calendars come from data, not memory.** `scripts/scenes/climate.ts` pulls 30-year monthly normals (temp, precipitation) per city from the Open-Meteo archive (ERA5, one consistent source for all 16), writes `docs/climate/<city>.json`, and CC picks profile boundaries where the normals actually shift (e.g. monsoon onset where precipitation normals jump). Cross-check against the national met service's climate page by reading it; never scrape BoM. Record any disagreement in BUILD_STATUS. Calendars stay `[PROPOSED]` until this check is done.
  - Calendar **must cover all 365/366 days with no gaps or overlaps** (schema-validated), wrap across New Year, and handle the southern hemisphere by being dated per city, not by a flag.
  - Tests: blend is continuous (day-to-day change ≤ 1/14 + ε), every date maps to valid weights summing to 1, leap day, local-midnight rollover for each tz, Sydney/Melbourne flipped vs NYC/London, preview `?date=` works, season variants stay inside the per-city asset budget.
- [ ] P5-12 **Solar position (local, no API, no dependency).** Reuse `web/src/lib/heat/solar.ts` (NOAA equations, already cited in `docs/DATA_SOURCES.md`): altitude from latitude, longitude and the UTC instant. Tests against published reference values for Mumbai, Stockholm and Sydney, a DST day, and the four McMurdo cases (2026-03-20, 2026-06-21, 2026-09-22, 2026-12-21 at local solar midnight and noon: polar day, polar night). Never assume clock noon is solar noon.
- [x] P5-13 **Sky, sun and moon from the sun.** Ten sky bands per look (arrays `SKY` and `SKY_TOD` from the illustration source), mixed by the `phaseMix` weights. Special slots: windows lit warm at dusk and night, clock faces lit, flames never tinted, sky seen through openings takes the sky colour; every other colour is multiplied per channel by the look's tint. Night adds 70 seeded stars and a crescent moon at the city's moon cell (above 0.5 night weight, hard cut). The sun is a disc with a 2-cell halo along a quadratic curve through the city's dawn, day and dusk cells, drawn only on sky cells, only above -2 degrees. Recomputed about once a minute. The site theme toggle does not affect the scene.
- [ ] P5-14 **Flags.** `scenes.weather` (default off) disables rain, snow, fog, wind, thunder, heat shimmer and the live weather-to-scene mapping; `scenes.seasons` (default off) disables the season engine. Code and tests stay and keep passing. With both off the scene needs no API and no snapshot.
- P5-15 removed 2026-11-28: one scene per city, no variants, no `cityBackground` setting.
- [ ] **PHASE GATE - done when:** the draw kit, `phaseMix` and the four-look renderer are in, the McMurdo polar tests pass, and New York City and Mumbai render a full local-time day (night, dawn, day, dusk) inside the chunk and bake budgets; solar tests pass for Mumbai, Stockholm, Sydney and McMurdo; both flags off needs no snapshot; the season blend still passes its tests for the legacy stubs (flag on).

### P6 — Live weather → scene (D8–D18) — Track B
**v1 scope (2026-11-27): everything in P6 is built but disabled behind `scenes.weather`, default off (P6-08).** When enabled, input is **only** `snapshot.now` (+ `aq` band, `wbgt` band for tint/shimmer). No fetch of its own.

- [x] P6-01 **Mapping table** WMO → `SceneState { sky, precip, intensity 0–3, fog, storm }`. Codes Open-Meteo emits `[VERIFY vs docs]`: 0,1,2,3, 45,48, 51,53,55, 56,57, 61,63,65, 66,67, 71,73,75, 77, 80,81,82, 85,86, 95, 96,99 (hail codes 96/99 only from models with native hail output `[V✓]`). Unit test: every listed code maps to a state; unknown code → overcast + log. — 2026-11-26
- [x] P6-02 **Effects** (cut line in P9: fog and heat first): — 2026-11-26
  | State | Scene |
  |---|---|
  | Rain 51–67, 80–82 | streaks lean with wind, splash pixels on ground/roofs, puddle ripples; heavier = more streaks + darker sky |
  | Snow 71–77, 85–86 | flakes in 2–3 sizes drifting with wind; thin roof/tree cap builds slowly |
  | Wind (speed, gust, dir) | 2-frame tree/flag sway, faster clouds, blown leaves (dust/sand in dry cities); rain/snow slant |
  | Fog 45, 48 | dithered haze layer thickens, far terrain fades |
  | Thunder 95–99 | dark sky, heavy rain, one slow brighten, never a strobe |
  | Smoke/smog (live AQI band only) | hazy palette via lookup table. **Never part of any city's baseline** (Delhi included): it shows only while the live AQI band is poor (headline standard, threshold `[PROPOSED]` US AQI ≥ 151, tune with real data). A city's expected smog season is metadata only: if smog shows outside it, log a flag for review, don't suppress it |
  | Heat (WBGT band) | shimmer: row-offset displacement of far terrain, standard tier only |
  | Clear 0–3 | sun/moon, drifting clouds |
- [x] P6-03 **Wind bands** from 10 m wind `[PROPOSED]`: calm < 10 km/h, breeze 10–25, windy 25–40, gale > 40; thresholds overridable per city. — 2026-11-26
- [x] P6-04 **Transitions:** crossfade 6–10 s; **hysteresis**: a new state must persist for two consecutive snapshots (or 10 min) before the scene switches; severe states switch immediately. No flapping on a code boundary. — 2026-11-26
- [x] P6-05 **Live loop:** one poll every 10 min while visible, refetch on focus, none while hidden. Scene `setState` and page text update from the same object in the same tick. — 2026-11-26
- [x] P6-06 **Preview mode** for `/scenes` and tests: `?state=rain-heavy&time=night&wind=gale&season=monsoon` (or `&date=2026-07-15`). Always labelled "preview", never live. Snow in Dubai is allowed in preview, never live. — 2026-11-26
- [x] P6-07 **"Scenes never lie" tests:** with a mock snapshot per state, assert scene state, icon and text all agree. Add: for every city and every season, a clear-sky snapshot renders **no** rain, snow, fog or smog; a season never adds weather. — 2026-11-26
- [ ] P6-08 **Flag, default off.** With `scenes.weather` off: no weather effect draws, the scene never reads a snapshot, and the poll loop never starts. With it on: every P6-01 to P6-07 test still passes. Tests cover both settings.
- [ ] **PHASE GATE — done when:** all WMO codes + wind bands covered by tests; the Mumbai and NYC stubs react to a scripted weather sequence with smooth transitions and no flapping (flag on); with the flag off nothing weather-related renders and no snapshot is read.

### P7 - City scenes: the 16 illustrations as code (Track B)
One 16:9 scene per city, 320 x 180 cells, 16 cities. Method and decisions: the scene spec and the scene rebuild prompt (both private). The 16 PNGs in `design/scenes/illustrations/` are reference only: never shipped, never imported, never traced, never sampled. The programs that drew them are in `design/scenes/illustrations/source/`; each city's program is ported to TypeScript (same picture, not the same bytes).

**Authoring format**
- Shared draw kit in `web/src/scenes/draw/`: canvas (point, rect, poly, line, disc, global y offset), the helpers the approved programs use, organic-edge helpers, seeded with the engine PRNG. Pure functions, no DOM.
- Per city: `web/src/scenes/cities/<slug>/draw.ts` (`export function draw(c: Canvas): void`) and `scene.config.ts` (id, seed, tz, focusX, horizonY, sun cells, moon cell, ambient). Small `.pix` sprites stay allowed for repeated things. The engine runs `draw` at load and bakes the result into indexed layers.
- No pixel data of any kind (PNG, base64, RLE, hex rows) in source or in the build; a test scans for it.
- `scripts/scenes/build.ts` validates a city and renders `_shots/scenes/<slug>-{night,dawn,day,dusk}.png` and `<slug>-vs-ref.png` (reference left, rebuild right). Sheets are dev only and never shipped.

**Rules**
- No humans, flags, text, signage, logos or brand marks. Light from top-left, three tones and an outline per object.
- No light-show patterns (Eiffel sparkle, Burj Khalifa, Opera House projections, and so on): lit windows are plain lit cells.
- Nothing weather-like is baked into a scene (no smog, snow, fog, haze, light shows). Weather and seasons stay behind their flags and are not wired to drawn scenes yet.
- A landmark must stay recognisable in the mobile crop around `focusX`.

**Per-city workflow**
1. Read the city's program in `source/`, the PNG and the `*-time-of-day.png` sheet.
2. Port it to `draw.ts` and `scene.config.ts`. Replace and delete the old 320 x 72 files for that slug; fix the tests that named them.
3. `npm run scenes:build`, open the four looks and the vs-ref sheet, compare by eye, up to 4 rounds, write a 5-line diff in BUILD_STATUS. No pixel-difference tuning, no colour sampling from the PNG.
4. Checks: determinism, edge guard in all four looks, floaters, no-image-data, budgets, theme toggle changes nothing in the scene, axe on the page, tsc, lint, test, build, sync:check, size, check-rebrand.
5. Tick the city, add one Done-log line. `[HUMAN]` local glance is noted in BUILD_STATUS.

**Order**
- Phase A: New York City, Mumbai. Owner approves the sheets (`PROMPT_4_SCENE_REBUILD.md` gate), then Phase B.
- Phase B: Singapore, Berlin (they also replace old strip scenes), Delhi NCR, London, Paris, Sydney, Melbourne, San Francisco, Dubai, Nairobi, Stockholm, Bengaluru, Rio de Janeiro, McMurdo Station (last: the polar test).

**City scene checklist** (tick a city only when its checks pass)
- [x] New York City (2026-11-28, Phase A; the owner still looks at the sheets: PHASE GATE A)
- [x] Mumbai (2026-11-28, Phase A; the owner still looks at the sheets: PHASE GATE A)
- [x] Singapore (2026-11-28, Phase B batch B1)
- [x] Berlin (2026-11-28, Phase B batch B1)
- [x] Delhi NCR (2026-11-28, Phase B batch B1)
- [x] London (2026-11-28, Phase B batch B1)
- [x] Paris (2026-11-28, Phase B batch B1)
- [x] Sydney (2026-11-29, Phase B batch B2)
- [x] Melbourne (2026-11-29, Phase B batch B2)
- [x] San Francisco (2026-11-29, Phase B batch B2)
- [x] Dubai (2026-11-29, Phase B batch B2)
- [x] Nairobi (2026-11-29, Phase B batch B2)
- [x] Stockholm (2026-11-29, Phase B batch B3)
- [x] Bengaluru (2026-11-29, Phase B batch B3)
- [x] Rio de Janeiro (2026-11-29, Phase B batch B3)
- [x] McMurdo Station (2026-11-29, Phase B batch B3)

Season looks per city (look only, P5-11) are not part of this plan for now: the season engine stays behind `scenes.seasons` (default off) and is not wired to drawn scenes. The per-city season table and the ERA5 climate pass resume if the owner turns seasons back on.

Per-city done checklist beyond the scene: adapters + QC fixtures, ground truth or "unvalidated" label, attribution, limitations note.

- [x] **PHASE GATE A (New York City + Mumbai) - done when:** both scenes pass the time-of-day checks (night, dawn, day, dusk, transitions, sun and moon positions); chunk and bake budgets met; contrast, flash and perf gates green; the site theme toggle does not change the scene; no image data in the scene path; the owner has looked at the sheets and approved Phase B.
- [x] **PHASE GATE B (all 16) - done when:** every city box above is ticked, McMurdo polar tests pass, and the full gate (tsc, lint, test, build, sync:check, size, check-rebrand, axe) is green.

### P8 — Site integration (D14–D26)
- [ ] P8-01 **City page**: scene hero (poster → canvas), verdict-first block, now/hourly/daily, AQI and WBGT badges, provenance drawer (sources used, ages, method names, `modelled`/`observed`, station distance), animation toggle in settings.
- [ ] P8-02 **Ward page**: city scene cropped to banner; same data from the nearest station / city snapshot, labelled with station distance. **No fabricated ward-level temperature or AQI.**
- [ ] P8-03 **GPS → ward**: browser geolocation on user action only. Round to 2 decimals (≈ 1 km) **on the device**, `POST /api/locate` (body, not URL; do not log bodies), point-in-polygon against simplified ward polygons, return ward + nearest station + distance. Outside the 16 cities → "not covered" + nearest supported city. Coordinates never stored.
- [x] P8-04 **Ward picker** without a map: city list/search → ward list. Map stub only: `[DECIDE@D20]`. - 2026-12-18
- [x] P8-05 **Settings** (`SettingsStore` interface; local implementation now): `units`, `aqiStandard: 'us' | 'local'`, `aqiSource: 'blend' | <sourceId>` (only sources we can reach free), `animations`, `language`. Versioned schema, try/catch around storage. Interface lets P10 swap in account sync. - 2026-12-18
- [ ] P8-06 **Share**: ward/city card as a **share image only** (PNG via canvas, scene + verdict + data date + provenance line + weatherwarden mark) and proper OG tags; then WebM loop via `MediaRecorder` on the scene canvas (check Safari support `[VERIFY]`); GIF is cut. Every export shows the data date.
- [ ] P8-07 `/scenes` preview page (flip city × weather × time × season/date, labelled "preview").
- [ ] P8-08 `/accuracy`, `/sources` (attributions: Open-Meteo link text "Weather data by Open-Meteo.com" and CAMS ENSEMBLE credit `[V✓]`; DWD source line `[V✓]`; OGL statements for Met Office and Defra `[V✓]`; others from the registry).
- [ ] P8-09 **PWA**: manifest, service worker caching app shell + last-good snapshot for the user's city; offline banner shows data age; no push; cache size ≤ budget.
- [ ] P8-10 **JSON API** `/api/v1/…`: city snapshot, hourly, AQ with raw + index, accuracy summary; documented in `/docs/api`; CORS open; same cache; rate-limit friendly headers.
- [ ] P8-11 **MCP server**: tools `get_city_now`, `get_air_quality`, `get_accuracy` returning snapshot + provenance; evals in CI with canned fixtures; `llms.txt`.
- [ ] P8-12 Analytics: Vercel Analytics only; no new trackers.
- [ ] **PHASE GATE — done when:** a user can open the Mumbai or NYC page, see the live scene + numbers + provenance, flip settings, snap GPS to a ward, export a card, install the PWA and read the API/MCP output.

### P9 — Hardening and release gates (D20–D26)
- [ ] P9-01 Lighthouse CI on city, ward, home (mobile preset) — budgets of §3.
- [ ] P9-02 axe + keyboard pass on every page in both themes; reduced-motion run; contrast sampling under scene.
- [ ] P9-03 Perf: 4× CPU throttle p95 frame time; 30-min memory run; hidden-tab CPU ≈ 0.
- [ ] P9-04 Cross-browser: Chrome, Firefox, Safari (iOS + macOS). Document gaps.
- [ ] P9-05 Nightly Playwright e2e: open each finished city → scene mounts → mock states → screenshots match baselines → GPS snap with mocked geolocation → share export works.
- [ ] P9-06 Failure drills: kill each source in turn → stale/"no live data" behaviour correct; all sources down → no fake numbers.
- [ ] P9-07 **Cut line if G2 is at risk:** drop in this order — heat shimmer, fog, WebM clip, PWA offline snapshot, wave-1 scene for Berlin. **Never cut:** accuracy labels, provenance, raw AQ values, QC, rain/snow/wind scenes for the references.
- [ ] P9-08 Release checklist in `docs/RELEASE_CHECKLIST.md`.

- [ ] **PHASE GATE — done when:** every §3 budget passes in CI, P9-06 failure drills pass, `docs/RELEASE_CHECKLIST.md` is all ticked, and the cut line (P9-07) has been applied only if G2 was at risk.

### P10 — After D20 `[DECIDE@D20]`
- [ ] P10-01 **First commit and repo** (owner triggers). CI on GitHub Actions: tests, budgets, claims linter, licence check, secret scan.
- [ ] P10-02 **Scheduler**: choose between GitHub Actions cron (free) and Vercel Pro cron. Enables forward verification (P4-09) and hourly snapshot precompute.
- [ ] P10-03 **Accounts**: needed for researcher/dev features and personalisation. Not Supabase-by-default; provider choice at D20. Prepare now: `SettingsStore` interface, settings schema versioning, no provider code. When accounts ship: rewrite the privacy line (we then collect email + settings), add data export + delete, consent copy, and decide the researcher/dev feature list (API keys, bulk export, higher limits — owner to define).
- [ ] P10-04 **Map decision**: none / Leaflet (≈ 42 kB gzip `[V✓]`) / MapLibre (≈ 200–270 kB gzip `[V✓]`) behind a "Show map" button. Self-hosted PMTiles needs OSM attribution `[V✓]`. Beware false precision in smooth AQ/temp layers.
- [ ] P10-05 Weekly city drops (§6 order).

---

## 6. City matrix (16 cities, one illustration each; roster set 2026-11-28)

`temp/AQ sources` lists candidates. **Verify each licence and endpoint before building the adapter** (`[VERIFY]` unless ticked).

| City (wave) | Scene identity | Local temp / obs | Local AQ | Local index | Ground truth for validation |
|---|---|---|---|---|---|
| Singapore (1) | equatorial harbour, dense green, daily showers; Marina Bay Sands, Supertrees, Merlion; no live snow | NEA via data.gov.sg: air temp (≈ 22 stations, 1–5 min) `[V✓]`, WBGT 15-min `[V✓]`; free key raises limits `[V✓]` | NEA PM2.5 hourly by region `[V✓]`, PSI `[VERIFY]` | PSI `[VERIFY]` | NEA temp, WBGT, PM2.5 |
| Berlin (1) | flat city, river/lakes, wide sky; Brandenburg Gate, TV tower | DWD CDC OpenData, CC BY 4.0, no registration, attribution "Quelle: Deutscher Wetterdienst" and a modification note `[V✓]` | UBA / Berlin Senate / EEA `[VERIFY]` | EAQI | DWD stations (list `[VERIFY]`) |
| New York City (1) | island skyline, harbour, bridges, **snow reference**; Empire State, Brooklyn Bridge, Statue of Liberty | NWS `api.weather.gov` station obs, User-Agent required, no key `[V✓]`; METAR via aviationweather.gov, 100 req/min `[V✓]` | AirNow API, free key, hourly rate limit, data-use guidelines `[V✓]` | US AQI | NWS stations; AirNow |
| Mumbai (1, reference scene) | sea-facing coast, monsoon, sea wind, palms; Gateway of India, Bandra-Worli Sea Link | IMD `[VERIFY licence/API]` + Open-Meteo models | CPCB real-time via data.gov.in (hourly, India OGD licence) `[V✓]`; MPCB stations via OpenAQ `[V✓]`; SAFAR contested in press, **do not weight** | CPCB NAQI | CPCB AQ stations; IMD for temp `[VERIFY]` |
| Delhi NCR (2) | flat plain, wide boulevards, red sandstone; **the Red Fort only (owner call 2026-12-29: the NCR is too big for one picture, so the scene is Delhi, not the whole region)**; look changes by season (§P7 season table); **no baked-in smog** — hazy palette appears only when live AQI is poor (expected season Oct–Jan `[VERIFY]`) | IMD `[VERIFY]` | CPCB (59 Delhi stations per CPCB, Nov 2026) `[V✓]`; PM > 999 µg/m³ excluded by CPCB `[V✓]` | CPCB NAQI | CPCB stations |
| Bengaluru (2) | plateau, lakes, trees; Vidhana Soudha, Lalbagh glass house; elevation ≈ 900 m `[VERIFY]` | KSNDMC `[VERIFY]` | CPCB / KSPCB `[VERIFY]` | CPCB NAQI | CPCB AQ; temp `[VERIFY]` |
| London (3) | river city, low grey sky; Elizabeth Tower, Tower Bridge, the Shard, **London Eye** | Met Office DataPoint/DataHub under OGL with fair-use limits `[V✓]`, confirm which product is current and free `[VERIFY]` | Defra UK-AIR, OGL, attribution `[V✓]`; London networks `[VERIFY]` | UK DAQI `[VERIFY]` | Met Office / Defra |
| Paris (3) | river, rooftops, one hill; Eiffel Tower, Arc de Triomphe, Sacré-Cœur | Météo-France open data `[VERIFY]` | Airparif / EEA `[VERIFY]` | EAQI | `[VERIFY]` |
| San Francisco (3) | hills, bay, **fog**, smoke seasons; Golden Gate, Transamerica | NWS + METAR `[V✓]` | AirNow `[V✓]`, BAAQMD `[VERIFY]` | US AQI | NWS; AirNow |
| Dubai (2) | desert coast, dunes, heat, sand when windy; Burj Khalifa, Burj Al Arab | NCM `[VERIFY]` (assume no open API); Open-Meteo models | OpenAQ / CAMS `[VERIFY]` | US AQI | limited → "unvalidated" |
| Nairobi (2) | highland savanna beside a skyline; KICC, acacia, giraffes; elevation ≈ 1,800 m `[VERIFY]` | Kenya Met Dept `[VERIFY]` | AirQo / OpenAQ `[VERIFY]` | US AQI | likely "unvalidated" |
| Sydney, Melbourne (4) | harbour/headlands; flat grid + trams; Opera House, Harbour Bridge / Flinders St, Eureka | **Do not scrape or redistribute BoM**: default terms allow own/organisational use and not supplying others, real-time products are a paid registered-user service `[V✓]`. Use Open-Meteo models; state agencies for AQ | NSW / Vic EPA / QLD `[VERIFY]` | state categories `[V✓ QLD]` | check what BoM terms allow for **internal-only** validation `[VERIFY]` |
| Stockholm (3) | islands/water, old town, snow, low sun; Gamla Stan, City Hall tower | SMHI open data `[VERIFY]` | SLB / Stockholm `[VERIFY]` | EAQI | `[VERIFY]` |
| Rio de Janeiro (4) | bay city under granite peaks; Christ the Redeemer, Guanabara Bay | Open-Meteo models + METAR SBGL, SBRJ `[V✓ 2026-11-28]`; INMET `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]`, likely "unvalidated" |
| McMurdo Station (4) | polar coast, sea ice and volcano; Observation Hill, Mount Erebus; **polar day and polar night** (scene follows sun altitude) | Open-Meteo models + METAR NZCM (Williams Field) `[V✓ 2026-11-28]`; US Antarctic Program / AMRC `[VERIFY]` | `[VERIFY]` | `[VERIFY]` | `[VERIFY]`, likely "unvalidated" |

Notes: GEMS air-quality coverage (5°S–45°N, 75°E–145°E) includes Delhi, Bengaluru, Singapore; excludes Mumbai, Dubai, Australia — treat as optional enrichment, not a dependency. Landmark choices are proposals; the team may swap them.

---

## 7. Data source registry (seed; verified items only)

| Source | Facts checked 2026-11-25 |
|---|---|
| Open-Meteo forecast | many national models combined; per-model selection via `models`; free API for non-commercial use under 10,000 calls/day, 5,000/h, 600/min; CC BY 4.0, link "Weather data by Open-Meteo.com" required next to displayed data |
| Open-Meteo air quality | CAMS: Europe 0.1° (~11 km) hourly, global 0.4° (~45 km) 3-hourly; attribution to CAMS ENSEMBLE data provider **and** Open-Meteo required |
| Open-Meteo history | Historical Forecast (archived forecasts, 2021/22→), Previous Runs (lead-time offsets), Single Runs (by init time), Archive (ERA5, 1940→) |
| data.gov.sg (NEA) | air temp every 5 min (station level), WBGT every 15 min, PM2.5 hourly by region; Open Data Licence "free for personal or commercial use"; API key gives higher limits, rate limits enforced from 31 Dec 2025 |
| DWD OpenData | CC BY 4.0 / GeoNutzV, no registration, attribution required, commercial OK, modifications must be labelled |
| NWS API | no key, User-Agent required, rate limit unpublished, US-government data |
| AirNow API | free key, data-use guidelines, hourly per-key limits (hit limit → no data until next hour) |
| OpenAQ v3 | API key required; free 60/min, 2,000/h; do not call from many clients directly |
| CPCB / data.gov.in | real-time AQI resource, hourly granularity, India OGD licence |
| Defra UK-AIR | OGL, attribution statement required |
| Met Office DataPoint | OGL with fair-use limits (confirm current product) |
| BoM | default copyright terms limit supplying material to others; real-time products paid for registered users |

Anything not in this table is `[VERIFY]` and gets added here by CC with the date it was checked.

---

## 8. Test vectors (fixtures; derive more from the cited documents)

**US AQI, PM2.5 (2024 table), truncate input to 0.1, linear formula `(Ihi−Ilo)/(BPhi−BPlo)·(C−BPlo)+Ilo`, round to integer** — computed 2026-11-25, cross-check against EPA's AQI calculator `[VERIFY]`:

| PM2.5 µg/m³ | AQI |
|---|---|
| 0 | 0 |
| 4.5 | 25 |
| 9.0 | 50 |
| 9.1 | 51 |
| 12.0 | 56 |
| 20.0 | 71 |
| 35.4 | 100 |
| 35.5 | 101 |
| 55.4 | 150 |
| 55.5 | 151 |
| 125.4 | 200 |
| 125.5 | 201 |
| 225.4 | 300 |
| 225.5 | 301 |

**CPCB NAQI sub-index, PM2.5 24-h** (formula as published: upper AQI of the previous category + (reading − upper concentration of the previous category) × (AQI width ÷ concentration width)) `[V✓ example 45 → 75]`:

| PM2.5 µg/m³ | sub-index |
|---|---|
| 30 | 50 |
| 45 | 75 |
| 60 | 100 |
| 75 | 150 |
| 90 | 200 |
| 120 | 300 |
| 250 | 400 |
| 150 | 323 |

A second published example: **150 µg/m³ → 323** `[V✓ ies.gov.in]` (our formula: 300 + (150−120)×100/130 = 323.08 → 323). Add it as a fixture. Non-breakpoint values (e.g. 31 → 51.67) need CPCB's rounding/truncation rule before the first release `[VERIFY]`. The 251+ "Severe" band formula is not in any fixture above `[VERIFY]`.

**NowCast fixture:** implement per §P3-03; derive expected values from EPA's technical document example and its calculator, not from this file `[VERIFY]`.

**Property tests:** AQI never decreases as concentration increases; no jump larger than 1 AQI point across a breakpoint boundary beyond the documented discontinuity; unit round-trips (µg/m³ ↔ ppb) within tolerance; fusion of identical inputs returns that input; QC never mutates its input.

---

## 9. Defaults CC uses if the owner has not answered (and open items)

| Item | Default |
|---|---|
| Headline AQI standard | US AQI (2024 breakpoints), local indices opt-in |
| Cities without ground truth | live data shown, labelled "unvalidated" |
| Temperature granularity | city-level + nearest-station label; no invented ward values |
| Cards | share artifacts only |
| Share output | PNG still first, WebM second, GIF cut |
| Public deploy | none before D20 |
| Wave-1 scenes by D26 | Mumbai, NYC, Singapore, Berlin |
| Accounts provider | decide at D20; no provider code before |
| Researcher/dev feature list | owner defines at D20 |
| Smog visuals | live AQI only, never baked into a city; expected seasons are metadata (say if you want it hard-gated to the season instead) |
| Season calendars | derived from ERA5 monthly normals, `[PROPOSED]` until checked per city |
| Cell size / canvas size | per `brand/` scenery; else values in P5 |

Open (CC must not guess): which Indian temperature source is legally usable (IMD vs others); whether Dubai/Nairobi have any free ground truth; what BoM allows for internal validation; EAQI/DAQI/PSI exact thresholds; Open-Meteo call weighting under load.

---

## Appendix A — Sources checked on 2026-11-25
- EPA, 2024 PM2.5 AQI fact sheet — https://www.epa.gov/system/files/documents/2024-02/pm-naaqs-air-quality-index-fact-sheet.pdf
- EPA NowCast fact sheet — https://19january2021snapshot.epa.gov/sites/static/files/2018-01/documents/nowcastfactsheet.pdf ; AirNow forum overview — https://forum.airnowtech.org/t/the-nowcast-for-ozone-and-pm/172
- CPCB NAQI summary — https://ies.gov.in/arthapedia/concept/national-air-quality-index ; CPCB methodology statements (news, Nov 10–11 2026) — https://www.newkerala.com/news/a/cpcb-clarifies-delhi-aqi-data-gaps-says-readings-150.htm
- EEA EAQI bands revision — https://www.eionet.europa.eu/etcs/etc-he/products/etc-he-products/etc-he-reports/etc-he-report-2024-17-eeas-revision-of-the-european-air-quality-index-bands ; https://airindex.eea.europa.eu/AQI
- EPA PurpleAir correction — https://amt.copernicus.org/articles/14/4617/2021/ ; warm-humid study — https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11900072/
- Open-Meteo: terms https://open-meteo.com/en/terms · licence https://open-meteo.com/en/licence · air quality https://open-meteo.com/en/docs/air-quality-api · historical forecast https://open-meteo.com/en/docs/historical-forecast-api · previous runs https://open-meteo.com/en/docs/previous-runs-api · single runs https://open-meteo.com/en/docs/single-runs-api
- OpenAQ — https://docs.openaq.org/using-the-api/rate-limits · https://docs.openaq.org/about/faq
- data.gov.sg — https://data.gov.sg/datasets/d_66b77726bbae1b33f218db60ff5861f0/view · https://guide.data.gov.sg/developer-guide/real-time-apis · https://www.nea.gov.sg/corporate-functions/resources/facts-figures/mq
- DWD — https://opendata.dwd.de/climate_environment/CDC/Terms_of_use.pdf · https://opendata.dwd.de/README.txt
- NWS API — https://www.weather.gov/documentation/services-web-API ; AirNow API FAQ — https://docs.airnowapi.org/faq ; aviationweather.gov API — https://aviationweather.gov/data/api/
- Met Office DataPoint terms — https://www.metoffice.gov.uk/services/data/datapoint/terms-and-conditions---datapoint ; Defra UK-AIR — https://uk-air.defra.gov.uk/about-these-pages
- BoM copyright / data services — https://www.bom.gov.au/copyright · https://www.bom.gov.au/resources/data-services · https://www.bom.gov.au/catalogue/Bureau_of_Meteorology_Anonymous_FTP_Service_user_guide.pdf
- QLD air quality categories — https://www.qld.gov.au/environment/management/monitoring/air/air-monitoring/air-quality-categories
- WBGT: Lemke & Kjellstrom 2012 — https://www.jstage.jst.go.jp/article/indhealth/50/4/50_MS1352/_article ; OSHA calculator — https://www.osha.gov/heat-exposure/wbgt-calculator ; Brimicombe et al. — https://pmc.ncbi.nlm.nih.gov/articles/PMC9941479
- Vercel cron limits — https://vercel.com/docs/cron-jobs/usage-and-pricing
- Map library sizes — https://mcp.depscope.dev/pkg/npm/maplibre-gl · https://labs.maptiler.com/sdk-benchmarks/ · https://blog.logrocket.com/leaflet-adoption-guide/ ; Protomaps — https://docs.protomaps.com/basemaps/downloads
