# Team plan: 4 weeks, 4 people, 3 CC seats

Drafted 2026-11-27. Owner: Anay (product, design lead, integrator). Days are counted from the plan's day zero (D0); calendar dates are not set in this public copy. Gates stay as in BUILD_PLAN: G0 D5, G1 D20, G2 D26, G3 D28.

## 1. The question: what is left for the team if CC finishes P2 to P4 now?

CC does the repeatable engineering. It cannot do judgment, taste, local knowledge, rights checks, real-world testing or storytelling. Those are the human work, and there is plenty. If P2 to P4 are done before D0, Seat A moves straight to P11 (researcher mode) once the owner releases it, so no seat idles.

What stays human (work packages, section 3): copy for every page; sourcing and clearing the 30 reference images; local-person checks of every scene; ward units and boundaries for 15 cities; verifying the 33 `[VERIFY]` data items and creating API keys; reading the WBGT, UV and wind threshold sources that unblock the verdict engine; finding ground truth per city; method cards, glossary and the event list; recipes, demo projects and usability tests; device, browser and screen-reader QA; the repository licence; the pitch, video and launch.

## 2. People and seats

**Humans.** Four role slots. Assign by skill; names are open `[OWNER]`. I do not know each teammate's strengths, so each slot lists what it needs.

| Slot | Focus | Skills needed |
|---|---|---|
| T1 Content and launch | copy, voice, README, pitch, video, launch posts | writing, storytelling, basic video editing |
| T2 Art and scenes | reference images, scene feedback, ward icons, art direction support | pixel art or design eye, patience for detail |
| T3 Data and domain | ward units, source verification, thresholds, ground truth, method content | research, reading standards and PDFs, some science |
| T4 Dev experience and QA | recipes, demo projects, usability tests, device and accessibility QA | coding, testing, empathy for users |
| Owner | design pass (tokens, layout, polish), integration, decisions, final say | n/a |

**CC seats (3 subscriptions).** Each seat is a separate CC session in the same folder. They merge by directory, not by git.

| Seat | Owns (directories) | Phases |
|---|---|---|
| A Data and research | `web/src/lib/data`, `lib/aqi`, `lib/heat`, `eval/`, `web/src/research/`, `web/src/app/research/` | P2, P3, P4, then P11 |
| B Scenes and site | `web/src/scenes/`, `scripts/scenes/`, `design/`, page routes (home, city, ward, dashboard, settings, share), `lib/locate`, `lib/settings` | P5, P6, P7, P8 (incl. P8-13 to P8-19) |
| C API, MCP, docs, DX | `web/src/app/api/v1/`, `web/src/app/docs/`, `mcp/`, `clients/`, `web/src/lib/api/`, `scripts/openapi` | P12, P9 checks for API, P13 tooling |

Shared and frozen unless the owner of the change updates every consumer: `web/src/lib/data/types.ts`, `wmo.ts`, `package.json`, `tsconfig.json`, `BUILD_PLAN.md` structure.
Collision rules with no git: each seat edits only its directories; shared files change through one seat at a time, announced in BUILD_STATUS; `BUILD_STATUS.md` keeps a section per seat (`## Seat A`, `## Seat B`, `## Seat C`) and a seat edits only its own; tick boxes with small exact edits and re-read the line afterwards (already in the plan). `[PROPOSED]` move the per-seat status into `docs/status/seat-{a,b,c}.md` if concurrent edits to one file cause damage.

## 3. Human work packages

Due dates are D-days. Deliver files into the **handoff folder** (section 4). "Blocks" says which CC task waits on it.

| ID | Slot | Deliverable | Acceptance | Due | Blocks |
|---|---|---|---|---|---|
| WP-01 | Owner, T2 | 30 reference images in `design/scene-refs/<slug>/1.png`, `2.png`, with a `SOURCES.md` per city (where each came from, who owns it, rights) | 2 per city; each has a source line; none is a screenshot of someone else's artwork without permission | D0 | P7 scenes |
| WP-02 | T1 | Voice guide (1 page) then copy for every slot in the copy map (private), by priority: home, city, ward, error states, about, methodology, privacy, terms, docs intro, research and dev landing | no copy slot left as the placeholder line for a page that ships; every factual claim links to a method card or a source | guide D2, rest D18 | P8-18, P11-11, P12-05 |
| WP-03 | T2 | Ward icon set (one per ward, 24 for Mumbai first), pixel style, brand palette; plus art notes for each scene | icons readable at 16 and 32 px; palette respected | D3 to D14 | ward cards |
| WP-04 | T3 | `docs/wards/<city>.md` for 15 cities: proposed ward unit, authority, boundary dataset, licence, download link, ward count, naming, fallback if no official wards | each city has a recommendation and a licence; Mumbai matches `config/wards/mumbai.yaml` | D0 to D6 | ward configs, P8-02/03 |
| WP-05 | T3 | Resolve the `[VERIFY]` items in BUILD_PLAN (list in BUILD_STATUS), create OpenAQ, AirNow, data.gov.sg keys, put keys in `web/.env.local` | each item gets an answer, a source URL and a date in `docs/DATA_SOURCES.md`; keys never pasted in chat | D0 to D8 | live adapters |
| WP-06 | T3 | `docs/verdict-sources.md`: WBGT band tables (Singapore MOH/NEA advisory, ISO 7243, NIOSH/ACGIH), WHO UV bands, wind gust bands, AirNow sensitive-group guidance, each with page references | exact thresholds transcribed with URL, page and date; disagreements between sources listed | D2 to D8 | P8-13, P11-08 |
| WP-07 | T3 | Ground truth per city: free station observations usable for validation (IMD, KSNDMC, Met Office, SMHI, and so on), licence, access method | table of 15 cities with "usable / unvalidated" and why; BoM internal-use question answered | D3 to D12 | P4 |
| WP-08 | T3, T1 | Method card drafts reviewed for plain language; glossary; limitations list; 6 to 8 real extreme events with two source links each | every event verified; every card readable by a non-specialist | D8 to D18 | P11-10, P11-11 |
| WP-09 | T4 | Recipe testing and proofreading; Postman or Bruno collection; 3 demo projects (README badge on the repo, a Slack or Discord bot, a Home Assistant sensor) | each recipe runs on a clean machine from the docs alone | D10 to D22 | P12-05, P12-10 |
| WP-10 | T4 | Usability tests: 5 people per round, three rounds (D10, D17, D24), script and notes | findings logged in BUILD_STATUS Questions with a default fix each | D10, D17, D24 | polish |
| WP-11 | T4 | QA: iOS Safari, Android Chrome, Firefox, a low-end phone; screen reader pass (NVDA or VoiceOver) | defect list with steps; no unreviewed critical defect at G2 | D18 to D26 | P9 |
| WP-12 | T1, Owner | Pitch: story, 3-minute demo script, deck, 90-second video, screenshots, README, final text; three timed rehearsals | rehearsal on the demo-mode build, offline | D14 to D28 | G3 |
| WP-13 | Owner, T3 | Repo licence decision (`LICENSE.TODO.md`), attribution page read-through, privacy text | licence chosen before the public repo at D20 | D12 to D18 | P10-01 |
| WP-14 | T1 | Launch posts, GitHub README polish, star plan, schedule (nothing public before D20) | posts drafted; schedule agreed | D20 to D28 | G3 |

## 4. Working rules before D20 (no git, no public deploy)

- Teammates cannot see the owner's folder. Use one shared drive folder `weatherwarden-handoff/` (Google Drive or OneDrive) with `inbox/` (deliverables), `done/` (accepted), and `questions/`. Each file is named `WP-nn-short-name.ext`.
- The owner (or a seat, on the owner's word) copies accepted files into the repo. Nobody else writes into the repo folder.
- After D20 the repo exists on GitHub and the same people open pull requests; the handoff folder stays for non-code files.
- Definition of done for a human WP: delivered, matches acceptance, linked from BUILD_STATUS, accepted by the owner in the daily check.

## 5. Four-week calendar

| When | Seat A | Seat B | Seat C | Humans |
|---|---|---|---|---|
| Nov 27 to 29 (pre-D0) | P2, P3, P4 as far as possible | P7 scenes from the images as they arrive | P12 groundwork only after release | owner: images, release decisions; T3 starts WP-04/05/06; T1 voice guide |
| Week 1, D0 to D6 (G0 D5) | finish P2 to P4, harness numbers | 30 scenes, city-time sky, P8-01 to P8-05 | P12-01 to P12-03 (envelope, endpoints, gating) | T3 WP-04 to WP-06; T2 WP-03; T1 WP-02 |
| Week 2, D7 to D13 | P11-01 to P11-05 (guard, charts, query, Explorer, exports) | P8-02 to P8-08, P8-13 verdict | P12-04 to P12-05 (terminal, portal), P12-07 MCP | T4 WP-09/10; T3 WP-07 |
| Week 3, D14 to D20 (G1 D20) | P11-06 to P11-09 (labs) | P8-14 to P8-17, share, PWA | P12-06 to P12-10 (SDKs, embeds, sandbox, recipes) | owner design pass starts D14 on tokens; WP-08; WP-13 |
| Week 4, D21 to D28 (G2 D26, G3 D28) | P11-10 to P11-13, P9 data checks | P8-18, P8-19, P13-01, P9 | P12-11 keys (if accounts), P12-13, P9 API checks | accounts (P10-03) D20 to D23 if chosen; polish; WP-11; WP-12 rehearsals; WP-14 |

If a gate is at risk, apply the cut line (BUILD_PLAN P9-07, extended in the private win plan). Never cut accuracy labels, provenance, raw AQ values or QC.

## 6. Decisions the owner owes (with deadlines)

| Decision | By | Why it matters | Default if silent |
|---|---|---|---|
| End date and review criteria | D0 | shapes the private win plan and the cut line | D28, generic criteria |
| Teammate to slot mapping | D0 | work cannot start | owner assigns |
| Ward unit per city | D3 (after WP-04) | ward pages and GPS | Mumbai only, others show the city |
| Accounts provider timing | D10 (proposed) vs D20 (current) | gates researcher and dev mode at launch | D20, build behind the entitlement interface |
| Repo licence | D18 | public repo at D20 | none; do not push |
| Release of HOLD phases (R-8X, R-11, R-12, R-13) | as capacity allows | CC does not start them otherwise | stays on hold |
| Package names (npm, PyPI) | D18 | SDK and CLI publishing | no publishing |

## 7. Rhythm

Daily 10-minute check (voice or chat): what shipped, what is blocked, what is next, read from `BUILD_STATUS.md`. Friday demo of the current build on demo mode. Weekly: owner reviews Questions-with-defaults and releases or holds phases. Each WP delivery gets a one-line reply within a day so nobody waits.

## 8. Risks

| Risk | Early sign | Response |
|---|---|---|
| 3 seats collide on shared files | a test goes red for no reason | directory ownership, one writer for shared files, per-seat status files |
| Token budget runs out unevenly | one seat idle, another capped | move seat work by phase, not by person; keep verification cheap |
| Scenes are late | fewer than 8 of 30 by D14 | ship the four anchors plus the ones done; the rest become weekly drops |
| Accounts arrive too late for gating | no provider chosen by D14 | launch researcher and dev mode open behind the same entitlement, state it honestly, gate when accounts ship |
| Upstream licence blocks an API field | `[VERIFY]` returns "no" | withhold the field (DEV_MODE 2.3), keep the UI honest |
| Human WPs slip | WP-04/06 not done by D8 | CC continues on fixtures; verdict and wards ship partial and say so |
| Owner unavailable for decisions | questions pile up | defaults stand; batch a decision list every Friday |
