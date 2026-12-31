# CLAUDE.md: WeatherWarden

WeatherWarden is one word with two capital Ws in every visible place (page titles, headings, alt text, manifests). The one exception is the wordmark artwork, which is set all lowercase as `weatherwarden` (owner change 2026-12-13); the monogram W stays a capital. Lowercase `weatherwarden` stays only in URLs, handles, repo and folder names, package names, env var names and file names. Tagline: "E2E Worldwide Weather Data." (capital E2E, Worldwide, Weather and Data capitalised, a full stop at the end; owner change 2026-12-13).

## Build plan (read first, every session)

Read `docs/BUILD_PLAN.md` and `docs/BUILD_STATUS.md` at the start of every session. Resume at the first unticked task. Tick boxes only per the Tick rule in BUILD_PLAN (done-when true, `npm test`, `npm run build`, `npm run sync:check`, `npm run size` green in this session, one evidence line in BUILD_STATUS). The hard rules in BUILD_PLAN section 0 apply to every task. Scope is the site only. Questions never block work: write them under "Questions-with-defaults" in BUILD_STATUS with the default used.

Key decisions and the rules that are never broken: `docs/KEY_DECISIONS.md`. Read it before changing anything.

## Code style (applies to every agent and every file)

- Write simple, basic code a student would write. Plain functions, plain names, no clever tricks, no layers that are not needed.
- Comments are short (one line, rarely two) and only where the code is genuinely hard to follow. No file headers longer than 3 lines, no comment on obvious lines, no essays. Sources and method notes belong in `docs/`, not in code.
- No em dashes or en dashes anywhere in code, comments or strings. Use a comma, colon, period or hyphen.
- No dead code, no commented-out code, no TODO noise except the standing `TODO` rule for missing facts.
- After any code change: `npx tsc --noEmit`, `npm run lint` and `npm test` must be clean.

## Standing rules

1. Git writes (init, add, commit, push) only when the owner asks in this session. Never force-push, rewrite history, change global git config, or delete branches.
2. Never modify the source repo this folder was copied from. Treat it as read-only and copy out of it.
3. Installs: npm only, only inside `web/` (the owner allowed it). No `pip`, `brew`, `apt`, `pnpm`, no `npm audit fix`, no `next upgrade`. If `next dev` prints a vulnerability notice, report it, do not act on it.
4. No invented data. Every ward, city fact, data source or number must come from the source repo files or the plan. If something is missing, write `TODO` and report it.
5. Secrets. Never copy `.env`, `.env.*` (except `.env.example`), keys, tokens, credentials or `*.pem`. Never print their values. List env var names only.
6. Licences are decided (owner, 2026-12-19): code is Apache-2.0 (`LICENSE`, `NOTICE`); `design/` and `brand/` are CC BY 4.0 (`design/LICENSE`, `brand/LICENSE`), credit required wherever used; the fonts in `brand/fonts/` keep the SIL OFL; the WeatherWarden name and logo are not licensed (no trademark grant). Never change or add a licence file without the owner.
7. Written copy is decided (2026-12-30): it lives in the code, written as if Phase 3 shipped, with a `TODO(phase-3)` comment next to each claim about something unbuilt. Do not put placeholder lines on a page. Contact details and legal text stay `PLACEHOLDER` until the owner decides them.
8. `web/` is the deploy root and must not read `../`. Brand files and config reach it through `npm run sync` (copies in `web/public/` and `web/generated/config/`, kept as normal files). Edit `brand/` and `config/`, then sync.

When something is ambiguous, stop and report instead of guessing.

## Brand facts

- Palette: Teal `#0EA5B3`, Emerald `#22C55E`, Charcoal `#111827`, Off-white `#FAFAFA`. Risk colours are for AQI and heat badges only.
- Type: Jersey 10 for the page title only (the one `h1` per page; the wordmark is artwork). JetBrains Mono for everything else: section headings, card titles, big numbers, badges, body, UI, tables, code (owner, 2026-12-18). One weight of Jersey 10 only: never fake bold. Keep `size-adjust: 130.6%` on Jersey 10 in `web/src/styles/fonts.css`. Neither font covers Devanagari, Kannada or Arabic.
- Logo: the monogram, the two Ws of WeatherWarden (Jersey 10 capital W, straight sides). First W white (charcoal on light backgrounds), second W green (emerald on dark, teal on light). Never redraw, recolour or crop the monogram to one letter.
- Icon: one off-white W on a charcoal tile, about 61% of the tile width, never full bleed. Favicons, app icons and avatars always use it.
- Wordmark: `weatherwarden`, one word, all lowercase (artwork only; written text keeps `WeatherWarden`). Weather white (charcoal on light), Warden green (emerald on dark, teal on light). Do not put it next to the monogram.
- The leaf, shield, eye and orb marks are retired.
- Night is the default theme. Day is a toggle.

## Folder map

`brand/` kit, `design/` page designs and scenes, `config/` cities, wards and schemas (the earlier project's own JSON is kept private), `data/` and `clients/` (copied from the earlier project as is), `pipeline/` data, `web/` Next.js app (the earlier project's parked pages are kept private, outside the build), `apps/` empty parked folders (mobile and extension work is out of scope; the macOS desktop app was dropped on 2026-12-31), `eval/` accuracy harness (not deployed), `mcp/` server, evals and skills, `content/` copy and launch assets, `docs/` plan and notes, `scripts/` string checks. Details in `README.md`.

## Phases

`docs/BUILD_PLAN.md` is the single source of truth for phases (P0 to P10). The scene engine is P5 to P7 (Track B), data accuracy is P1 to P4 (Track A). New code goes under `web/src/lib/<area>/` and `web/src/scenes/<area>/` (BUILD_STATUS Q1). Out of scope until the owner says otherwise: mobile apps, browser extension, WhatsApp/voice, 3D globe, tile maps, accounts and databases. The macOS desktop app is dropped (2026-12-31); ward level modelling and a solar physics layer take its place.

## Checks

`scripts/check-rebrand.sh` fails if an old name appears outside `scripts/rebrand-allowlist.txt`. Run it before sharing the folder.
`npm run sync:check` (in `web/`) fails if a synced copy differs from its source.
