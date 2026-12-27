# Accessibility test (W1-36)

Run 2026-12-25 on `main` after `3f1f4d5`. Test: `web/e2e/a11y.test.mjs`. Defects: issues #43 and #44, both to the UI owner. Standing issue for UI defects from QA: #14.
Re-run 2026-12-27 on `main` after `7ff5e1c` (both fixes): 148 tests passed, 0 findings in 140 combinations, `known-defects.json` is empty.

## How to run

From `web/`, on a fresh build:

```bash
npm run build
node --test e2e/a11y.test.mjs
```

The test starts `next start` itself on a free port, with every key from `.env.example` and the Upstash variables set to the empty string (no live sources, no rate limiter), and stops it at the end. Chrome is launched through `playwright-core` (`channel: "chrome"`). The pages may only talk to the test server: requests to any other host are refused.

| Variable | Effect |
|---|---|
| `BASE_URL` | Test an already running server instead of starting one |
| `ROUTES` | Comma list of paths, for example `ROUTES=/about,/mumbai`, to debug a few pages. An unknown path throws. The "fixed" warning is skipped when this is set |
| `E2E_WORKERS` | Pages tested in parallel (default: CPU count, at most 6). Each worker is its own browser context; there is one server |

Full run on 2026-12-25: 140 combinations and the 8 self-tests in 4 min 15 s with 6 workers on a 16-core Windows machine (7 min 9 s when another full run was using the machine).

## What is tested

35 routes, each in night and day, at 1280 and 390 wide: 140 combinations. The list is built from the repo each run (`listRoutes()` in `web/e2e/lib.mjs`):

| Kind | Count | Source |
|---|---|---|
| Static pages | 11 | every `page.tsx` folder under `web/src/app` without a `[param]`: `/`, `/about`, `/cities`, `/dashboard`, `/design`, `/docs`, `/docs/api`, `/methodology`, `/scenes`, `/settings`, `/sources` |
| Doc pages | 4 | the slugs in `web/src/lib/ww/docs.ts` that have no page of their own: `getting-started`, `data-and-methods`, `mcp`, `faq` (`api` is the static `/docs/api`) |
| City pages | 16 | the files in `web/generated/config/cities` |
| Ward pages | 4 | one per city that has a ward file in `web/generated/config/wards` (Mumbai, New York City, San Francisco, Singapore): its first ward. The other 145 ward pages use the same template |

If a new dynamic page appears under `web/src/app`, `listRoutes()` throws until it is handled, so a route cannot be skipped silently.

Each page load throws, instead of being tested, unless the server answers HTTP 200, the page has hydrated in the requested theme (`<html data-theme>` and the shell both say so) and every drawn scene has finished drawing. Pages that must show a drawn scene (every city and ward page, `/dashboard`, `/design`, `/scenes`: 23 of the 35) also throw if they have none. Each combination loads the page three times in a fresh browser context:

1. Axe, then the skip link.
2. The Tab pass, the controls test, and axe again (the Tab pass has scrolled the page, so lazy parts and the solid home header are included).
3. Reduced motion (`prefers-reduced-motion: reduce`).

Besides the 140 combinations, eight tests prove the checks can fail: on small synthetic pages, a button with no focus ring, a keyboard trap, a menu that Escape does not close, an infinite animation under reduced motion, a canvas that keeps redrawing, and a drawn scene that is missing or blank; and against the real server, `openPage` must refuse a page that answers 404, a page that stays in the wrong theme and a page that lacks a required scene. A `ROUTES` filter that names an unknown route throws instead of running nothing.

## The checks

Check names are what the test prints and what `known-defects.json` uses.

| Check | What it does |
|---|---|
| `axe:<rule id>` | axe-core 4.14 with its default rules (WCAG A and AA plus best practices), on the real rendered page with real colours. One finding per failing element. The opt-in AAA and experimental rules are not run |
| `keyboard:skip-link` | The first Tab stop is a link to an element that exists and is the main landmark; Enter moves focus into `main`; the next Tab does not go back above it |
| `keyboard:focus-ring` | Every Tab stop shows a focus indicator. An own outline that can be seen passes at once; anything else (a ring drawn on a sibling, a background change) passes only if the pixels around the control differ between focused and not focused |
| `keyboard:focus-offscreen` | The focused element is inside the window |
| `keyboard:focus-covered` | The point at the centre of the focused element's visible part is not covered by another element (a sticky header over it) |
| `keyboard:order` | Tab order matches what is shown: no CSS `order` or reversed flex that reorders controls against the source, and focus never moves up the page (a jump to a column on the right is allowed) |
| `keyboard:unreachable` | Every control that was Tab-able when the page loaded was reached (a widget root that passes focus to an item inside it counts) |
| `keyboard:trap` | Tab always moves on and leaves the page within the number of Tab-able controls plus 30 presses; Shift+Tab from the last stop goes to the stop before it |
| `keyboard:theme-toggle` | Both theme switches (header and footer) change the theme with Space, change it back with Enter, and keep `aria-checked`, the shell and `<html>` in step |
| `keyboard:disclosure` | Enter opens and closes every `<details>` summary |
| `keyboard:escape` | Any control with `aria-haspopup` or `aria-expanded` that opens a menu, dialog or listbox: Escape closes it and focus returns to the control. The site has no such control today (`web/src/components/ui/dialog.tsx` is not used by any page), so this is covered by a synthetic test only |
| `motion:running` | An animation or transition is still running 1.5 s after the first read |
| `motion:infinite` | An infinite CSS animation is declared with a duration over 1 ms |
| `motion:transition` | An element has a CSS transition longer than 1 ms |
| `motion:canvas` | A `<canvas>` picture differs between two reads 1.5 s apart, or the number of canvases changes between the reads |
| `motion:canvas-unreadable` | A canvas has no 2D context (for example WebGL), so its pixels cannot be compared. This fails instead of passing silently |
| `motion:no-scene` | A page that must show a drawn scene (see above) has no `canvas.ww-drawn` under reduced motion |
| `motion:blank-canvas` | A `canvas.ww-drawn` holds fewer than 20 colours; the same limit as `web/scripts/shots.mjs` |
| `motion:media` | A video or audio element autoplays or is playing, or an `img` is a GIF or APNG |
| `motion:smil` | The page has SVG `animate`, `animateTransform` or `animateMotion` elements |
| `motion:unusable` | Under reduced motion: no visible heading, `main` without text, text stuck at opacity 0, or an uncaught page error |

The 1 ms limit is the repo's own convention: the reduced-motion rules in `web/src/app/globals.css` and `web/src/app/_ww/ww.css` set durations to 0.01 ms or `none`.

## Result

Re-run 2026-12-27 on `main` after `7ff5e1c`: 0 findings in 140 combinations, and the 8 checks-themselves tests pass (148 tests total). The two defects from 2026-12-25 are fixed:

| Issue | Owner | Check | Where | Cause | State |
|---|---|---|---|---|---|
| #43 | anay (`area-ui`) | `keyboard:focus-covered` | every route except `/`, both themes, both widths (136 findings) | The skip link (`.ww-skip`, `z-index: 10`) was drawn under the sticky header (`z-index: 40`), so nothing showed on the first Tab | Fixed in `7ff5e1c`; no longer reproduces |
| #44 | anay (`area-ui`) | `keyboard:order` (two signals) | all 35 routes, both themes, 390 only (140 findings) | At 640 px and below the CSS showed the theme switch before the nav links, but the source and Tab order were nav then switch | Fixed in `7ff5e1c`; no longer reproduces |

No defect was found for: axe (no violation on any page, either theme, either width, at the top of the page and after scrolling), focus rings, focus traps, unreachable controls, the theme switches, `<details>`, reduced motion (no running animation, no infinite animation, no transition over 1 ms, canvases still, no autoplay, pages usable) or the home page at 1280.

## Known defects file

`web/e2e/known-defects.json` lists the defects above so the test is green while they are open. An entry has:

| Field | Meaning |
|---|---|
| `issue` | GitHub issue number |
| `check` | A check name from the table |
| `routes` | A path, `"*"` for every route, or `"kind:static"`, `"kind:doc"`, `"kind:city"`, `"kind:ward"` |
| `theme`, `width` | Optional: only this theme or width |
| `selector` | Optional: part of the selector the finding reports |
| `note` | Free text |

Any finding that matches no entry fails its combination with a list of what is new. An entry that matches nothing in a full run prints `fixed: remove from known-defects.json: #<n> ...` and does not fail. When an owner fixes an issue, delete its entries in the same change.

## Not covered

Screen reader output, zoom to 200% and 400%, text spacing, forced colours, pointer-only features (hover), colour contrast of the focus ring itself, and the axe rules that are off by default (AAA, experimental). The two themes are tested as the visitor chooses them (`ww-theme`); the system colour scheme is not emulated.
