// Accessibility e2e: every route, night and day, 1280 and 390 wide: axe, keyboard only, reduced motion.
// Run from web/ against a build: npm run build, then node --test e2e/a11y.test.mjs. See docs/qa/accessibility.md.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { checkAxe, checkControls, checkKeyboard, checkReducedMotion, checkSkipLink } from "./a11y-checks.mjs";
import { THEMES, WIDTHS, launchBrowser, listRoutes, openPage, startServer } from "./lib.mjs";

const KNOWN = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "known-defects.json"), "utf-8"));
const ONLY = process.env.ROUTES ? process.env.ROUTES.split(",") : null;
const ROUTES = listRoutes().filter((r) => !ONLY || ONLY.includes(r.path));
const WORKERS = Number(process.env.E2E_WORKERS ?? Math.min(os.availableParallelism(), 6));

let server;
let browser;
const seen = new Set();
let knownCount = 0;
const COMBOS = ROUTES.length * THEMES.length * WIDTHS.length;

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  server?.stop();
  console.log(`a11y: ${ROUTES.length} routes x ${THEMES.length} themes x ${WIDTHS.length} widths = ${COMBOS} combinations, ${knownCount} known findings`);
  // with a route filter the run cannot tell whether a listed defect is fixed
  if (ONLY) return;
  KNOWN.forEach((k, i) => {
    if (!seen.has(i)) console.log(`fixed: remove from known-defects.json: #${k.issue} ${k.check} ${k.selector ?? ""} (no longer reproduces)`);
  });
});

/** A known defect names its check, the routes (a path, "*" for all, or "kind:city" / "kind:ward" / "kind:doc" / "kind:static"), and optionally a theme, a width and part of the selector. */
function isKnown(k, route, theme, width, f) {
  if (k.check !== f.check) return false;
  if (k.theme && k.theme !== theme) return false;
  if (k.width && k.width !== width) return false;
  if (k.selector && !f.selector.includes(k.selector)) return false;
  return k.routes.some((r) => r === "*" || r === route.path || r === "kind:" + route.kind);
}

async function inFreshPage(route, options, run) {
  const { page, context, errors } = await openPage(browser, server.base, route.path, options);
  try {
    return await run(page, errors);
  } finally {
    await context.close();
  }
}

async function runChecks(route, theme, width) {
  const o = { theme, width };
  const found = [];
  found.push(...(await inFreshPage(route, o, async (page) => [...(await checkAxe(page)), ...(await checkSkipLink(page))])));
  found.push(...(await inFreshPage(route, o, async (page) => [...(await checkKeyboard(page)), ...(await checkControls(page)), ...(await checkAxe(page))])));
  found.push(...(await inFreshPage(route, { ...o, reducedMotion: true }, (page, errors) => checkReducedMotion(page, errors))));
  const unique = new Map(found.map((f) => [`${f.check}|${f.selector}|${f.detail}`, f]));
  return [...unique.values()];
}

describe("every route, both themes, both widths", { concurrency: WORKERS }, () => {
  for (const route of ROUTES) {
    for (const theme of THEMES) {
      for (const width of WIDTHS) {
        it(`${route.path} ${theme} ${width}`, async () => {
          const fresh = [];
          for (const f of await runChecks(route, theme, width)) {
            const i = KNOWN.findIndex((k) => isKnown(k, route, theme, width, f));
            if (i < 0) fresh.push(f);
            else {
              seen.add(i);
              knownCount++;
            }
          }
          assert.equal(fresh.length, 0, "new defects (fix them, or file an issue and list them in known-defects.json):\n" + fresh.map((f) => `  ${f.check} ${f.selector}: ${f.detail}`).join("\n"));
        });
      }
    }
  }
});

describe("the checks themselves", () => {
  const SKIP = '<a href="#m">skip</a><main id="m" tabindex="-1">';

  async function onPage(html, options, run) {
    const context = await browser.newContext({ viewport: { width: 800, height: 600 }, ...options });
    try {
      const page = await context.newPage();
      await page.setContent(html);
      return await run(page);
    } finally {
      await context.close();
    }
  }
  const checks = (findings) => findings.map((f) => f.check);

  it("sees a button with no focus ring and accepts the default ring", async () => {
    const bare = await onPage(`${SKIP}<button style="outline:none">bare</button></main>`, {}, checkKeyboard);
    assert.ok(checks(bare).includes("keyboard:focus-ring"));
    const normal = await onPage(`${SKIP}<button>normal</button></main>`, {}, checkKeyboard);
    assert.deepEqual(checks(normal), []);
  });

  it("sees a keyboard trap", async () => {
    const found = await onPage(`${SKIP}<button onkeydown="if (event.key === 'Tab') event.preventDefault()">trap</button></main>`, {}, checkKeyboard);
    assert.ok(checks(found).includes("keyboard:trap"));
  });

  it("sees a menu that Escape does not close, and accepts one that does", async () => {
    const menuPage = (closes) => `<button id="b" aria-haspopup="menu" aria-expanded="false">menu</button>
      <div role="menu" id="m2" hidden><button>item</button></div>
      <script>
        b.onclick = () => { b.setAttribute("aria-expanded", "true"); m2.hidden = false; };
        ${closes ? 'document.onkeydown = (e) => { if (e.key === "Escape") { m2.hidden = true; b.setAttribute("aria-expanded", "false"); b.focus(); } };' : ""}
      </script>`;
    const stuck = await onPage(menuPage(false), {}, checkControls);
    assert.ok(checks(stuck).includes("keyboard:escape"));
    const closes = await onPage(menuPage(true), {}, checkControls);
    assert.ok(!checks(closes).includes("keyboard:escape"));
  });

  it("sees a page that keeps moving under reduced motion", async () => {
    const html = "<style>@keyframes pulse { to { opacity: 0.3; } } .p { animation: pulse 1s infinite; }</style><h1>x</h1><main><p class='p'>moving</p></main>";
    const moving = await onPage(html, { reducedMotion: "reduce" }, (page) => checkReducedMotion(page, []));
    assert.ok(checks(moving).includes("motion:infinite"));
    assert.ok(checks(moving).includes("motion:running"));
  });
});
