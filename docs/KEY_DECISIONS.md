# Key decisions

The owner's locked decisions and the rules that are never broken. Read this before changing anything. A change to anything here needs the owner's yes in an issue or PR, and a dated line in the table below. Longer write-ups live in `docs/decisions/`.

## Purpose

WeatherWarden is a more usable alternative to the classic weather app. It does that with four things: the reasons behind the temperature, better forecasting, top headlines for each city, and a ward by ward analysis. Copy and design lead with these. "Better forecasting" is not claimed as a fact until the eval results (W2-12 to W2-15) back it; until then the copy says what is shown (forecasts with their source and uncertainty).

## Rules never to break

1. **Honest data.** Every number shows its data date and its source. No invented data: if a fact is missing, say so. Ward and neighbourhood values are called "modelled". Numbers that come from the 2026-11-26 recording say how old they are on their card, and the ward page keeps its "recorded, replayed" label.
2. **Credits stay visible** on every page that shows data.
3. **Free and open source, forever.** Code is Apache-2.0. `design/` and `brand/` are CC BY 4.0 (credit required). Fonts keep the SIL OFL. The name and logo are not licensed. Never add or change a licence file without the owner.
4. **Secrets never leave the machine.** No key, token or `.env` value in git, issues, PRs, chat, screenshots or logs. Say the variable name only. Only `.env.example` is committed.
5. **No tracking** beyond Vercel Analytics. A location is never stored. An account holds an email, a settings JSON and API key hashes, nothing else.
6. **Brand.** Pixel art. Colours come from the tokens only (`web/tokens.css` and `brand/guidelines/tokens.css` stay identical). Jersey 10 is for the one page `h1` only, JetBrains Mono for everything else. Two body sizes. One card style: 1px border, 8px radius, no shadow. Risk colours appear only where a risk level is shown. Night is the default theme, day is a toggle.
7. **Name and writing.** Write `WeatherWarden`, one word, two capital Ws. The wordmark artwork is lowercase, and `weatherwarden` stays only in URLs, repo and package names, env var names and file names. Tagline: "E2E Worldwide Weather Data." No em dashes or en dashes anywhere (code, copy, commits, issues). No invented figures in copy (no user, star or accuracy numbers).
8. **No planning or status words on screen** ("phase", "coming soon", "sample values"). Status lives in code, as a `TODO(phase-3)` comment next to the claim.
9. **Size budget.** City routes stay at or under 201 kB first-load JavaScript (`npm run size`). The home page stays at or under 195 kB gzip. Do not add a client dependency without measuring.
10. **`web/` is the deploy root and reads nothing from `../`.** Edit `brand/` and `config/`, then run `npm run sync`. `npm run sync:check` must pass.
11. **Installs** are npm only, inside `web/`. No `npm audit fix`, no `next upgrade`.
12. **Git.** `main` needs the `web` and `secret scan` checks. No force-push, no history rewrite, no deleting branches. Commit small, stage by path, and never `git add .` in a folder others are also editing.
13. **Before every push** these pass: `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run build`, `npm run sync:check`, `npm run size`, and `bash scripts/check-rebrand.sh` from the repo root.
14. **Every page's hero or art region carries `data-ww-hero`**, because the custom scrollbar hides until it is scrolled past.

## Decisions

| Topic | Decision | Date |
|---|---|---|
| Name and tagline | `WeatherWarden`, "E2E Worldwide Weather Data." | 2026-12-13 |
| Live site | `https://weather-warden.vercel.app`, repo `AnayDhawan/WeatherWarden`, public | 2026-12-29 |
| Cities | 16. Delhi's slug is `delhi` (not `delhi-ncr`); the old paths answer 308 | 2026-12-29 |
| Accounts | Supabase Auth, Google or email link, nothing else. The site needs no login. Details: `decisions/ACCOUNTS.md` | 2026-12-28 |
| Researcher mode | One login mode, not two. It opens API keys, MCP, developer tools, csv, json and citation exports, and a ward-level dashboard starting with Mumbai (values modelled). Replaces the separate developer and researcher modes | 2026-12-30 |
| Map | None for now. Wards are picked by list, search and `POST /api/locate`. Look again when ward-level values exist. `decisions/MAP.md` | 2026-12-29 |
| Refresh | GitHub Actions calls `/api/cron/snapshot` hourly at :07. `decisions/SCHEDULER.md` | 2026-12-29 |
| Packages | `weatherwarden` on npm and PyPI, `weatherwarden-mcp` on npm. `decisions/PACKAGES.md` | 2026-12-29 |
| AQI headline | One standard for every city: US AQI, 2024 PM2.5 breakpoints, NowCast for real-time PM. National indices are opt-in. Config value `AQI_STANDARD` | 2026-11-25 |
| Temperature method | Not final. Shipping default is the per-city mean of reliable local and global sources. The eval harness decides (`TEMP_METHOD`) | 2026-11-25 |
| Open-Meteo | Free tier, attribution shown, site stays non-commercial. If that changes, buy the commercial licence first | 2026-11-25 |
| Location | GPS to the nearest ward inside the 16 cities. Outside them: "not covered", offer the nearest city | 2026-11-25 |
| Scenes | One 16:9 scene per city, 320 x 180 cells, drawn in code (no image, GIF or video backgrounds). Time of day follows the city's sun altitude. No weather in scenes. Every moving vehicle moves in the direction its sprite faces. London and Bengaluru vehicles keep to the left | 2026-12-30 |
| Home page | Plain and sober. Hero, figures, cities, a short feature set, FAQ ("Frequently Asked Questions"), open source. One section offers choices and a way to explore more. No "now" card | 2026-12-29 |
| Copy | Written as if Phase 3 shipped. Status lives in code comments. No invented numbers | 2026-12-29 |
| Footer | Always night. The call to action band and the big wordmark above the links show on the home page only. The band is the headline with two buttons below it: "Read the API docs" and "View the source". No download button (no Mac app), no social icons. The footer carries no data credits and no notes block: they live on /sources ("Sources and credits", one link in the Resources column), and one safety line ("Not for emergencies: follow alerts from your local authorities.") stays in the base bar | 2026-12-31 |
| City page header | Title, facts and the units toggle on the left, the scene on the right. No data date line in the header (each card carries its own data date) | 2026-12-30 |
| Docs | Code and copy-and-paste text sits in a code box with a copy button | 2026-12-30 |
| Scope | Site, API, MCP and client libraries. Real ward level modelling (values labelled modelled) and a solar physics layer (solar constant, insolation, energy balance) take the place of the desktop app. Out: the macOS desktop app (dropped 2026-12-31), mobile apps, browser extension, WhatsApp and voice, 3D globe, tile maps | 2026-12-31 |
| Audience | A niche, not the general public: students and teachers learning climate physics, plus researchers and developers who work with weather data | 2026-12-31 |
| Hackathon scope | No classroom mode. Real ward level values for Mumbai come in Phase 2 (#135). The solar physics layer, the Sun Lab (solar constant, insolation, surface energy balance), is Phase 3 (#136, milestone phase-3-sun-lab; the old desktop milestone was renamed because the Mac app is dropped) | 2026-12-31 |
| Hackathon | CosmoHacks 2026, Middle and High School division. Build window Dec 19 2026 to Jan 18 2027 4 PM CST (Jan 19 3:30 AM IST). Team of four: Anay, Yash, Satvik, Ayan. Prior work (the earlier project and everything up to the initial public release) is disclosed in the README and the submission | 2026-12-31 |

## Open

- Contact address for the About page (today: GitHub issues only).
- When to publish the npm and PyPI packages.
- New questions go to `docs/BUILD_STATUS.md` under "Questions-with-defaults".
