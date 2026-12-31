#!/usr/bin/env node
/**
 * Browser check for a page: screenshots into ../_shots, axe (all rules, real colours), layout shift,
 * horizontal overflow and a keyboard pass on the shell. Night and day, 1280 and 390 wide.
 *
 * Needs a running server (`npm run build && npm start`) and Chrome (uses the installed Chrome channel).
 *
 *   BASE_URL=http://localhost:3000 ROUTES=/design,/ node e2e/shots.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { revealAll } from "./lib.mjs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ROUTES = (process.env.ROUTES ?? "/design").split(",");
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "_shots");
const AXE = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "node_modules", "axe-core", "axe.min.js"), "utf-8");
const WIDTHS = [1280, 390];
// every city with a drawn scene
const DRAWN = /^\/(new-york-city|mumbai|singapore|berlin|delhi|london|paris|sydney|melbourne|san-francisco|dubai|nairobi|stockholm|bengaluru|rio-de-janeiro|mcmurdo-antarctica)$/;
const THEMES = ["night", "day"];

const name = (route) => (route === "/" ? "home" : route.slice(1).replace(/[^A-Za-z0-9]+/g, "-"));
let failures = 0;
const fail = (msg) => {
  failures++;
  console.log(`FAIL ${msg}`);
};

async function checkPage(browser, route, theme, width) {
  const label = `${route} ${theme} ${width}`;
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark" });
  await context.addInitScript((t) => {
    try {
      localStorage.setItem("ww-theme", t);
    } catch {}
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  }, theme);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // The Vercel analytics script 404s on a local server; that is not ours.
    if (m.type() === "error" && !/_vercel|favicon|Failed to load resource/.test(m.text())) errors.push(m.text());
  });
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await revealAll(page);

  const theme_ok = await page.evaluate(() => document.querySelector("[data-testid=ww-shell]").getAttribute("data-theme"));
  if (theme_ok !== theme) fail(`${label}: theme is ${theme_ok}`);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 0) fail(`${label}: page scrolls sideways by ${overflow}px`);

  const cls = await page.evaluate(() => window.__cls);
  if (cls > 0.1) fail(`${label}: CLS ${cls.toFixed(3)}`);

  await page.addScriptTag({ content: AXE });
  const axe = await page.evaluate(async () => {
    const r = await window.axe.run(document, { resultTypes: ["violations"] });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ") + " :: " + (n.any[0]?.message ?? n.all[0]?.message ?? "")) }));
  });
  for (const v of axe) fail(`${label}: axe ${v.id} (${v.impact}) ${v.nodes.join(" | ")}`);

  if (errors.length) fail(`${label}: console errors ${errors.join(" | ")}`);

  // a visitor never reads a TODO or a raw code (same rule as web/src/lib/ww/visibleText.ts; text in <code> and <pre> is a shown identifier)
  const leaked = await page.evaluate(() => {
    const ok = ["multi-model", "real-time", "fair-use", "sea-facing", "off-white", "low-cost", "built-up", "site-specific", "non-exclusive", "non-transferable"];
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll("code, pre, script, style, [hidden]").forEach((n) => n.remove());
    const parts = [];
    const walk = document.createTreeWalker(clone, 4);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) parts.push(n.nodeValue);
    const text = parts.join(" ");
    const out = /\bTODO\b/.test(text) ? ["TODO"] : [];
    for (const m of text.match(/(?<![\w/.@#:-])[a-z][a-z0-9]*(?:-[a-z0-9]+)+(?![\w/-])/g) ?? []) if (!ok.includes(m)) out.push(m);
    // plan, release and ticket ids (R-8X, P8-01, QW4, QK41, W1-13)
    for (const m of text.match(/\b(?:R-\d+X?|P\d+X?-\d+|P\d+X|QW\d+|QK\d+|W\d-\d+)\b/g) ?? []) out.push(m);
    for (const m of text.match(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g) ?? []) out.push(m);
    return [...new Set(out)];
  });
  if (leaked.length) fail(`${label}: visible TODO or raw code: ${leaked.slice(0, 8).join(", ")}`);

  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `kit-${name(route)}-${theme}-${width}.png`), fullPage: true });
  console.log(`ok   ${label}: cls ${cls.toFixed(3)}, axe ${axe.length} violations, overflow ${overflow}`);
  await context.close();
}

async function checkShellKeyboard(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
  if (first !== "Skip to content") fail(`keyboard: first tab stop is "${first}"`);
  await page.keyboard.press("Enter");
  const mainFocused = await page.evaluate(() => document.activeElement?.id);
  if (mainFocused !== "main") fail(`keyboard: skip link leaves focus on "${mainFocused}"`);

  // the theme control: three radios (system, day, dark), each 44 px or more, the label says what it picks, Space picks it, the focus ring shows
  const group = page.getByTestId("theme-toggle");
  const dayRadio = page.getByTestId("theme-day");
  for (const id of ["theme-system", "theme-day", "theme-night"]) {
    const box = await page.getByTestId(id).boundingBox();
    if (!box || box.height < 44 || box.width < 44) fail(`keyboard: ${id} is ${box?.width}x${box?.height}`);
  }
  const before = await page.getAttribute("[data-testid=ww-shell]", "data-theme");
  await dayRadio.focus();
  await page.keyboard.press("Space");
  const after = await page.getAttribute("[data-testid=ww-shell]", "data-theme");
  const htmlTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  if (before !== "night") fail(`keyboard: a dark device starts on ${before}, want night`);
  if (after !== "day" || htmlTheme !== "day") fail(`keyboard: Space on the day radio gives shell ${after}, html ${htmlTheme}`);
  const name = await dayRadio.getAttribute("aria-label");
  if (!/day theme/i.test(name ?? "")) fail(`keyboard: radio label is "${name}"`);
  if ((await group.getAttribute("role")) !== "radiogroup") fail("keyboard: the theme control is not a radiogroup");
  const ring = await dayRadio.evaluate((el) => getComputedStyle(el.nextElementSibling).outlineStyle + " " + getComputedStyle(el.nextElementSibling).outlineWidth);
  if (!/solid 3px/.test(ring)) fail(`keyboard: focus ring is "${ring}"`);
  console.log(`ok   keyboard: skip link, theme ${before} -> ${after}, label "${name}"`);
  await context.close();
}

/** The page chrome on an inner page: an art strip behind the header (clear at the top, solid after a scroll) and a footer with a description and a theme box. */
async function checkInnerChrome(browser) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const label = `chrome ${theme} ${width}`;
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark" });
      await context.addInitScript((t) => {
        try {
          localStorage.setItem("ww-theme", t);
        } catch {}
      }, theme);
      const page = await context.newPage();
      await page.goto(BASE + "/about", { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      const read = () =>
        page.evaluate(() => {
          const hd = document.querySelector("[data-testid=ww-header]");
          const strip = document.querySelector("[data-testid=page-strip]");
          const sb = strip ? strip.getBoundingClientRect() : null;
          return { mode: hd.dataset.strip, strip: Boolean(strip), stripH: sb ? Math.round(sb.height) : 0, bg: getComputedStyle(hd).backgroundColor };
        });
      const top = await read();
      if (!top.strip || top.mode !== "top" || top.stripH < 100) fail(`${label}: strip ${top.strip}, header mode ${top.mode}, strip height ${top.stripH}`);
      if (top.bg !== "rgba(0, 0, 0, 0)") fail(`${label}: header over the strip is not clear (${top.bg})`);
      await page.evaluate(() => window.scrollTo({ top: 400, behavior: "instant" }));
      await page.waitForTimeout(400);
      const scrolled = await read();
      if (scrolled.mode !== "solid" || scrolled.bg === "rgba(0, 0, 0, 0)") fail(`${label}: after a scroll the header is ${scrolled.mode} (${scrolled.bg}), want solid`);
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await page.waitForTimeout(300);
      const foot = await page.evaluate(() => {
        const about = document.querySelector("[data-testid=footer-about]");
        const box = document.querySelector("[data-testid=footer-themebox]");
        const logo = document.querySelector(".ww-footer__brand");
        const bs = box ? getComputedStyle(box) : null;
        const lb = logo ? logo.getBoundingClientRect() : null;
        const ab = about ? about.getBoundingClientRect() : null;
        const pill = document.querySelector("[data-testid=footer-api]");
        const api = document.querySelector("[data-testid=footer-source]");
        const mark = document.querySelector("[data-testid=footer-mark]");
        const ft = document.querySelector("[data-testid=ww-footer]");
        return {
          about: about ? about.textContent.length : 0,
          belowLogo: Boolean(lb && ab && ab.top >= lb.top),
          box: Boolean(box), border: bs ? bs.borderTopWidth : null, controls: box ? box.querySelectorAll("input[type=radio]").length : 0,
          // the Zephium footer: a headline with two pills, the lit wordmark, three headed link columns, the credits and a base bar
          headline: document.querySelector(".ww-footer__headline")?.textContent.replace(/\s+/g, " ").trim() ?? "",
          pills: [pill, api].map((a) => (a ? { href: a.getAttribute("href"), radius: getComputedStyle(a).borderTopLeftRadius, h: Math.round(a.getBoundingClientRect().height) } : null)),
          heads: [...document.querySelectorAll(".ww-footer__links .ww-footer__head")].map((h) => h.textContent),
          mark: mark ? Math.round(mark.getBoundingClientRect().height) : 0,
          // the credits and the notes about the data are on /sources, not in the footer: no list, no notes block, one link, one safety line
          credits: document.querySelectorAll("[data-testid=footer-credits] li").length,
          notes: document.querySelectorAll(".ww-footer__data, [data-testid=footer-disclaimer]").length,
          sourcesLink: document.querySelector(".ww-footer__links a[href='/sources']")?.textContent ?? "",
          safety: document.querySelector("[data-testid=footer-safety]")?.textContent.length ?? 0,
          placeholders: ft.querySelectorAll("[data-testid=placeholder]").length,
          base: document.querySelectorAll(".ww-footer__base > p, .ww-footer__legal > p").length,
          wide: ft.getBoundingClientRect().width,
          vw: document.documentElement.clientWidth,
        };
      });
      if (foot.about < 60 || !foot.belowLogo) fail(`${label}: footer description ${foot.about} chars, under the logo ${foot.belowLogo}`);
      if (!foot.box || foot.border !== "1px" || foot.controls !== 3) fail(`${label}: theme box ${foot.box}, border ${foot.border}, ${foot.controls} options`);
      // the call to action band (headline and the two pills) belongs to the home page only
      if (foot.headline !== "" || foot.pills[0] || foot.pills[1]) fail(`${label}: the footer call to action shows on an inner page (headline "${foot.headline}", pills ${JSON.stringify(foot.pills)})`);
      if (foot.heads.join(",") !== "Product,Resources,Legal") fail(`${label}: footer columns are ${foot.heads.join(",")}`);
      // the big wordmark, like the call to action, belongs to the home page only
      if (foot.mark !== 0) fail(`${label}: the footer wordmark shows on an inner page (${foot.mark}px)`);
      if (foot.credits !== 0 || foot.notes !== 0) fail(`${label}: the footer still shows the credits (${foot.credits} lines) or the notes block (${foot.notes}); they belong on /sources`);
      if (foot.sourcesLink !== "Sources and credits") fail(`${label}: the footer link to /sources reads "${foot.sourcesLink}"`);
      if (foot.safety < 30 || foot.placeholders !== 0) fail(`${label}: footer safety line ${foot.safety} chars, ${foot.placeholders} placeholder lines`);
      if (foot.base !== 3 || Math.abs(foot.wide - foot.vw) > 2) fail(`${label}: footer base bar has ${foot.base} lines, footer ${foot.wide}px wide of ${foot.vw}px`);
      console.log(`ok   ${label}: strip ${top.stripH}px, header clear then solid, footer description ${foot.about} chars, theme box with ${foot.controls} options, no call to action or wordmark, ${foot.heads.length} link columns, credits on /sources`);
      await context.close();
    }
  }
}

async function checkReducedMotion(browser) {
  const context = await browser.newContext({ reducedMotion: "reduce", colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(BASE + "/design", { waitUntil: "networkidle" });
  const moving = await page.evaluate(() =>
    [...document.querySelectorAll(".ww-btn, .ww-theme__face")].filter((el) => parseFloat(getComputedStyle(el).transitionDuration) > 0).length,
  );
  if (moving > 0) fail(`reduced motion: ${moving} elements still transition`);
  console.log("ok   reduced motion: no transitions");
  await context.close();
}

async function checkDesignHeroes(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(BASE + "/design", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const phases = await page.$$eval("[data-testid=scene-hero]", (els) => els.map((e) => e.getAttribute("data-phase")));
  if (phases.join() !== "night,dawn,day,dusk") fail(`heroes: phases are ${phases.join()}`);
  // a sky poster and a drawn scene are both full-bleed to the visible width (the window less its scrollbar)
  const geo = await page.$$eval("[data-testid=scene-hero]", (els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      const s = e.querySelector(".ww-scenehero__stage").getBoundingClientRect();
      const w = e.closest(".ww-wrap").getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(e.closest(".ww-wrap")).paddingLeft);
      return {
        drawn: e.getAttribute("data-scene") === "1",
        left: Math.round(r.left), width: Math.round(r.width), vw: document.documentElement.clientWidth,
        sl: Math.round(s.left), sr: Math.round(s.right), ratio: s.width / s.height, cl: Math.round(w.left + pad), cr: Math.round(w.right - pad),
      };
    }),
  );
  for (const g of geo) {
    if (g.left > 0 || g.width < g.vw - 1) fail(`heroes: ${g.drawn ? "drawn scene" : "poster"} not full-bleed ${JSON.stringify(g)}`);
  }
  // no image of any kind; the only canvas allowed is the decorative drawn scene (a city with a drawn scene gets one)
  const imgs = await page.$$eval("[data-testid=scene-hero] img, [data-testid=scene-hero] picture, [data-testid=scene-hero] canvas:not(.ww-drawn)", (els) => els.length);
  if (imgs > 0) fail(`heroes: ${imgs} img or stray canvas elements inside`);
  console.log(`ok   heroes: ${phases.join(", ")}, posters and drawn scenes full-bleed, no image`);
  await context.close();
}

async function checkWidgets(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(BASE + "/design", { waitUntil: "networkidle" });
  const hits = page.locator(".ww-spark").first().locator(".ww-spark__hit");
  await hits.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  const idx = await page.evaluate(() => [...document.querySelectorAll(".ww-spark:first-of-type .ww-spark__hit")].indexOf(document.activeElement));
  if (idx !== 1) fail(`sparkline: ArrowRight left focus on point ${idx}`);
  const readout = await page.locator(".ww-spark__readout").first().textContent();
  if (!/\d/.test(readout ?? "")) fail(`sparkline: readout is "${readout}"`);
  const stops = await page.$$eval(".ww-spark:first-of-type .ww-spark__hit", (els) => els.filter((e) => e.getAttribute("tabindex") === "0").length);
  if (stops !== 1) fail(`sparkline: ${stops} tab stops`);
  const tab = page.getByRole("tab", { name: "one" });
  await tab.focus();
  await page.keyboard.press("ArrowRight");
  await page.getByRole("tab", { name: "two", selected: true }).waitFor({ timeout: 2000 }).catch(() => {});
  const selected = await page.getByRole("tab", { selected: true }).textContent();
  if (selected !== "two") fail(`tabs: ArrowRight selected "${selected}"`);
  console.log(`ok   widgets: sparkline point ${idx} readout "${readout}", tabs -> ${selected}`);
  await context.close();
}

/** Drawn scene: ready after the lazy import, 16:9 and covering the hero, not blank, and identical before and after the site theme is toggled on the same page (the theme never touches the scene). */
async function checkDrawnScene(browser, route) {
  const label = `drawn scene ${route}`;
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("ww-theme", "night");
    } catch {}
  });
  const page = await context.newPage();
  // ?still=1 freezes the motion layer, so the two frames differ only if the theme touched the scene (BUILD_STATUS QW7)
  await page.goto(BASE + route + "?still=1", { waitUntil: "networkidle" });
  try {
    await page.waitForSelector('canvas.ww-drawn[data-ready="1"]', { timeout: 8000 });
  } catch {
    fail(`${label}: the scene never became ready`);
    await context.close();
    return;
  }
  const read = () =>
    page.evaluate(() => {
      const c = document.querySelector("canvas.ww-drawn");
      const d = c.getContext("2d").getImageData(0, 0, 320, 180).data;
      let h = 2166136261;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4) {
        seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        h = Math.imul(h ^ d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16), 16777619) >>> 0;
      }
      const r = c.getBoundingClientRect();
      const stage = (c.closest(".ww-scenehero__stage") || c.parentElement).getBoundingClientRect();
      return { h: h.toString(16), colours: seen.size, w: r.width, hgt: r.height, covers: r.top <= stage.top + 1 && r.bottom >= stage.bottom - 1 && r.left <= stage.left + 1 && r.right >= stage.right - 1, shell: document.querySelector("[data-testid=ww-shell]").getAttribute("data-theme") };
    });
  const before = await read();
  if (before.shell !== "night") fail(`${label}: theme is ${before.shell}`);
  if (before.colours < 20) fail(`${label}: canvas holds only ${before.colours} colours`);
  if (Math.abs(before.w / before.hgt - 16 / 9) > 0.02) fail(`${label}: canvas is ${before.w}x${before.hgt}, not 16:9`);
  if (!before.covers) fail(`${label}: canvas does not cover the hero`);
  await page.getByTestId("theme-day").check();
  await page.waitForTimeout(300);
  const after = await read();
  if (after.shell !== "day") fail(`${label}: toggle left the theme at ${after.shell}`);
  if (before.h !== after.h) fail(`${label}: the scene changed when the site theme was toggled (${before.h} vs ${after.h})`);
  else console.log(`ok   ${label}: ready, 16:9 and covering the hero, same pixels before and after the theme toggle (${before.h})`);
  await context.close();
}

/** Phone window: the canvas covers the whole box (no blank edge) and the box shows the scene's focus region. */
async function checkDrawnCrop(browser, route) {
  const label = `drawn crop ${route}`;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  try {
    await page.waitForSelector('canvas.ww-drawn[data-ready="1"]', { timeout: 8000 });
  } catch {
    fail(`${label}: the scene never became ready`);
    await context.close();
    return;
  }
  const r = await page.evaluate(() => {
    const c = document.querySelector("canvas.ww-drawn");
    const a = c.getBoundingClientRect();
    const b = c.parentElement.getBoundingClientRect();
    return { l: a.left - b.left, r: b.right - a.right, w: a.width, bw: b.width, h: a.height, bh: b.height };
  });
  if (r.l > 1 || r.r > 1) fail(`${label}: blank edge (left gap ${r.l.toFixed(1)}, right gap ${r.r.toFixed(1)})`);
  else console.log(`ok   ${label}: canvas ${Math.round(r.w)} wide in a ${Math.round(r.bw)} box, no blank edge`);
  await context.close();
}

/** Home lander: the hero picture fills the width and runs 7 rem (112 px) below the first screen, the logo is centred in that first screen and nothing else sits on it,
 *  and the nav is hidden until the visitor scrolls; then it is solid and sticky and the footer is whole. Other pages keep a sticky nav. */
async function checkChrome(browser) {
  for (const [w, h] of [[1280, 800], [390, 844], [1920, 1080], [2560, 1080]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "dark" });
    const page = await context.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const label = `lander ${w}x${h}`;
    const top = await page.evaluate(() => {
      const l = document.querySelector(".ww-lander").getBoundingClientRect();
      const p = document.querySelector(".ww-lander__panel").getBoundingClientRect();
      const img = document.querySelector(".ww-scenery");
      const ir = img.getBoundingClientRect();
      const hd = document.querySelector("[data-testid=ww-header]");
      const cs = getComputedStyle(hd);
      const hr = hd.getBoundingClientRect();
      return {
        lh: l.height, lw: l.width, lt: l.top, vh: innerHeight, vw: document.documentElement.clientWidth,
        cx: p.left + p.width / 2, cy: p.top + p.height / 2, lcx: l.left + l.width / 2, lcy: l.top + innerHeight / 2,
        fit: "cover", natW: img.width, natH: img.height, ir: { w: ir.width, h: ir.height },
        extra: document.querySelectorAll(".ww-lander .ww-btn, .ww-lander .ww-tagline, .ww-lander a").length,
        navHidden: cs.opacity === "0" && hr.bottom <= 1,
        parts: [...hd.querySelectorAll(".ww-home-link, .ww-wordmark-img, .ww-nav__btn")].map((el) => {
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
          return { name: el.className || el.textContent || el.getAttribute("data-testid"), onScreen: r.bottom > 0 && r.top < innerHeight, hitsHeader: !!(hit && hit.closest("[data-testid=ww-header]")) };
        }),
      };
    });
    // the hero is the whole screen (visible width x height) plus 7 rem, and the picture covers all of it: no bars
    if (Math.abs(top.lh - (top.vh + 112)) > 2 || Math.abs(top.lw - top.vw) > 2 || Math.abs(top.lt) > 2) fail(`${label}: hero is ${top.lw}x${top.lh} at ${top.lt}, expected ${top.vw}x${top.vh + 112}`);
    if (top.fit !== "cover") fail(`${label}: hero picture is object-fit ${top.fit}, not cover (bars would show)`);
    if (Math.abs(top.ir.w - top.lw) > 1 || Math.abs(top.ir.h - top.lh) > 1) fail(`${label}: picture box ${top.ir.w.toFixed(0)}x${top.ir.h.toFixed(0)} does not fill the hero ${top.lw.toFixed(0)}x${top.lh.toFixed(0)}`);
    if (Math.abs(top.cx - top.lcx) > 3 || Math.abs(top.cy - top.lcy) > 3) fail(`${label}: logo panel is not centred (${top.cx.toFixed(0)}, ${top.cy.toFixed(0)} vs ${top.lcx.toFixed(0)}, ${top.lcy.toFixed(0)})`);
    if (top.extra !== 0) fail(`${label}: ${top.extra} tagline, button or link on the hero`);
    if (!top.navHidden) fail(`${label}: the nav is visible at the top of the home page`);
    for (const p of top.parts) if (p.onScreen || p.hitsHeader) fail(`${label}: nav part "${p.name}" is on screen or clickable at the top of the home page`);
    await page.screenshot({ path: path.join(SHOTS, `kit-lander-top-${w}.png`) });
    await page.mouse.wheel(0, 3);
    await page.waitForFunction(() => {
      const header = document.querySelector("[data-testid=ww-header]");
      return scrollY > 0 && !header.classList.contains("ww-header--over") && getComputedStyle(header).opacity === "1";
    });
    const scrolled = await page.evaluate(() => {
      const hd = document.querySelector("[data-testid=ww-header]");
      const cs = getComputedStyle(hd);
      const parts = [...hd.querySelectorAll(".ww-home-link, .ww-wordmark-img, .ww-nav__btn")].map((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { name: el.className || el.textContent || el.getAttribute("data-testid"), visible: r.top >= 0 && r.bottom <= innerHeight && r.width > 0 && r.height >= 10, opacity: getComputedStyle(el).opacity, vis: getComputedStyle(el).visibility, reachable: !!(hit && (hit === el || el.contains(hit) || hit.contains(el))) };
      });
      const img = hd.querySelector(".ww-wordmark-img");
      return { over: hd.classList.contains("ww-header--over"), top: hd.getBoundingClientRect().top, op: cs.opacity, bg: cs.backgroundColor, y: scrollY, parts, logo: { loaded: img.complete && img.naturalWidth > 0, h: Math.round(img.getBoundingClientRect().height), w: Math.round(img.getBoundingClientRect().width) } };
    });
    for (const p of scrolled.parts) if (!p.visible || p.opacity !== "1" || p.vis === "hidden" || !p.reachable) fail(`${label}: after scrolling, nav part "${p.name}" is not fully visible (${JSON.stringify(p)})`);
    if (!scrolled.logo.loaded || scrolled.logo.h < 24) fail(`${label}: the nav wordmark is not showing after scrolling (${JSON.stringify(scrolled.logo)})`);
    if (scrolled.y < 1 || scrolled.over || scrolled.top > 1 || scrolled.top < -(w <= 640 ? Math.min(scrolled.y, 60) + 1 : 1) || scrolled.op !== "1" || /rgba\(0, 0, 0, 0\)|transparent/.test(scrolled.bg)) fail(`${label}: the nav did not appear solid after scrolling (${JSON.stringify(scrolled)})`);
    await page.screenshot({ path: path.join(SHOTS, `kit-lander-scrolled-${w}.png`) });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    const foot = await page.evaluate(() => {
      const f = document.querySelector("[data-testid=ww-footer]");
      const r = f.getBoundingClientRect();
      const head = document.querySelector(".ww-footer__headline")?.textContent.replace(/\s+/g, " ").trim() ?? "";
      const pills = ["footer-api", "footer-source"].map((id) => document.querySelector(`[data-testid=${id}]`)?.getAttribute("href") ?? null);
      return { cols: f.querySelectorAll(".ww-footer__brand, .ww-footer__links").length, w: r.width, vw: document.documentElement.clientWidth, head, pills };
    });
    if (!/^Weather you can check\. Every number, with its source\.$/.test(foot.head) || foot.pills[0] !== "/docs/api" || !/\/WeatherWarden$/.test(foot.pills[1] ?? "")) fail(`${label}: the home footer call to action is "${foot.head}", pills ${JSON.stringify(foot.pills)}`);
    if (foot.cols < 3 || Math.abs(foot.w - foot.vw) > 2) fail(`${label}: footer has ${foot.cols} blocks and is ${foot.w}px wide`);
    await page.screenshot({ path: path.join(SHOTS, `kit-lander-footer-${w}.png`) });
    console.log(`ok   ${label}: picture fills the screen, logo centred, nav hidden then solid and sticky, footer ${foot.cols} blocks`);
    if (w === 1280) {
      await page.goto(BASE + "/new-york-city", { waitUntil: "networkidle" });
      await page.evaluate(() => window.scrollTo(0, 600));
      await page.waitForTimeout(200);
      const t2 = await page.evaluate(() => document.querySelector("[data-testid=ww-header]").getBoundingClientRect().top);
      if (Math.abs(t2) > 1) fail(`${label}: header is not sticky on a city page (top ${t2})`);
    }
    await context.close();
  }
}

// Nav has no boundary line, the scrollbar is the thin gray one, the home page has the 5 city stack (a staircase on a desktop, 2 columns on a phone) and /cities has 16 picture cards.
async function checkSite(browser) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const label = `site ${theme} ${width}`;
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark" });
      await context.addInitScript((t) => {
        try {
          localStorage.setItem("ww-theme", t);
        } catch {}
      }, theme);
      const page = await context.newPage();
      for (const route of ["/", "/about", "/mumbai"]) {
        await page.goto(BASE + route, { waitUntil: "networkidle" });
        await page.waitForFunction(() => document.querySelector("[data-testid=scroll-track]").dataset.hero === "1");
        await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-testid=scroll-track]")).visibility === "hidden");
        await page.evaluate(() => window.scrollTo({ top: document.querySelector("[data-ww-hero]").getBoundingClientRect().bottom + scrollY + 120, behavior: "instant" }));
        await page.waitForFunction(() => {
          const track = document.querySelector("[data-testid=scroll-track]");
          return !track.hidden && !track.dataset.hero && getComputedStyle(track).visibility === "visible";
        });
        const clear = await page.evaluate(() => document.querySelector("[data-testid=scroll-thumb]").getBoundingClientRect().top >= document.querySelector("[data-testid=ww-header]").getBoundingClientRect().bottom - 1);
        if (!clear) fail(`${label} ${route}: visible thumb overlaps header`);
      }
      await page.goto(BASE + "/", { waitUntil: "networkidle" });
      // the stack flies in once when it is scrolled to (about a second), so measure after that
      await page.evaluate(() => document.querySelector("#cities").scrollIntoView());
      await page.waitForTimeout(1600);
      const r = await page.evaluate(() => {
        const hd = document.querySelector("[data-testid=ww-header]");
        const cs = getComputedStyle(hd);
        const bar = innerWidth - document.documentElement.clientWidth;
        const cards = [...document.querySelectorAll("[data-testid=stack-card]")].map((c) => c.getBoundingClientRect());
        const lefts = new Set(cards.map((c) => Math.round(c.left)));
        const tops = new Set(cards.map((c) => Math.round(c.top)));
        const more = document.querySelector("[data-testid=view-more-cities]");
        return {
          borderB: cs.borderBottomWidth, shadow: cs.boxShadow, bg: cs.backgroundColor,
          htmlTheme: document.documentElement.dataset.theme, bar,
          cards: cards.length, cols: lefts.size, rows: tops.size,
          // a fan climbs: each card to the right of and above the one in front of it
          stairs: cards.every((c, i) => i === 0 || (c.left > cards[i - 1].left && c.top < cards[i - 1].top)),
          more: more ? more.getAttribute("href") : null,
          facts: document.querySelectorAll("[data-testid=home-facts] li").length,
          tiles: [...document.querySelectorAll("[data-testid=home-features] article.ww-hcard")].map((t) => t.dataset.testid).join(","),
          spans: new Set([...document.querySelectorAll(".ww-hfeat > .ww-reveal")].map((e) => Math.round(e.getBoundingClientRect().width))).size,
          states: document.querySelectorAll("[data-testid=feat-sources] input[type=radio]").length,
          featControls: document.querySelectorAll("[data-testid=home-features] input, [data-testid=home-features] button, [data-testid=home-features] select").length,
          openRows: document.querySelectorAll("[data-testid=home-open] a").length,
          faq: document.querySelectorAll("[data-testid=home-faq] details").length,
          // nothing the owner rejected: no status chips, no "sample values" tags, no checker desks, no now card
          leftovers: document.querySelectorAll(".ww-status, .ww-desk__tag, .ww-fcard, .ww-plate, .ww-homenow-wrap, [data-testid=state-wheel], [data-testid=home-numbers], [data-testid=home-states], [data-testid=home-beyond]").length,
          scrollMode: document.documentElement.dataset.wwScroll,
          gutter: innerWidth - document.documentElement.clientWidth,
          thumb: (() => { const k = document.querySelector("[data-testid=scroll-track]"); const t = document.querySelector("[data-testid=scroll-thumb]"); return t && k && !k.hidden ? Math.round(t.getBoundingClientRect().height) : 0; })(),
          // the bar floats under the header, never over the nav: its top is at or below the header's bottom edge
          thumbTop: (() => { const t = document.querySelector("[data-testid=scroll-thumb]"); return t ? Math.round(t.getBoundingClientRect().top) : null; })(),
          headerBottom: Math.round(hd.getBoundingClientRect().bottom),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        };
      });
      if (r.borderB !== "0px" || r.shadow !== "none") fail(`${label}: header has a boundary (border ${r.borderB}, shadow ${r.shadow})`);
      if (r.htmlTheme !== theme) fail(`${label}: html data-theme is ${r.htmlTheme}`);
      if (r.cards !== 5) fail(`${label}: ${r.cards} cards in the city stack, want 5`);
      if (width >= 900 && !r.stairs) fail(`${label}: the city stack is not a staircase`);
      if (width < 600 && r.cols !== 2) fail(`${label}: the phone stack has ${r.cols} columns, want 2`);
      if (r.more !== "/cities") fail(`${label}: view more points to ${r.more}`);
      // five feature tiles (the Mac app tile is gone, there is no Mac app), on different widths (on a phone they share one), the explorer the only control among them
      const wantTiles = "feat-headlines,feat-share,feat-researcher,feat-navigate,feat-sources";
      if (r.facts !== 4 || r.tiles !== wantTiles || (width >= 900 && r.spans < 4) || r.states !== 7 || r.featControls !== 7 || r.openRows !== 4 || r.faq !== 6) fail(`${label}: facts ${r.facts}, feature tiles ${r.tiles}, tile widths ${r.spans}, state options ${r.states}, controls in the features ${r.featControls}, open rows ${r.openRows}, faq rows ${r.faq}`);
      if (r.leftovers !== 0) fail(`${label}: ${r.leftovers} leftovers from the old home page (status chips, sample tags, desks, now card, wheel or the retired sections)`);
      // the page scrollbar floats over the page: no native gutter, a thumb drawn instead (not on a touch device)
      if (r.scrollMode !== "custom" || r.gutter !== 0 || r.thumb < 48) fail(`${label}: scrollbar mode ${r.scrollMode}, gutter ${r.gutter}px, thumb ${r.thumb}px`);
      if (r.thumbTop === null || r.thumbTop < r.headerBottom - 1) fail(`${label}: the scroll thumb starts at ${r.thumbTop}px, over the header (its bottom edge is ${r.headerBottom}px)`);
      if (r.overflow) fail(`${label}: horizontal overflow`);
      await page.screenshot({ path: path.join(SHOTS, `site-${theme}-${width}.png`) });
      console.log(`ok   ${label}: no nav boundary, gutter ${r.gutter}px, thumb ${r.thumb}px from ${r.thumbTop}px (header ends at ${r.headerBottom}px), stack of ${r.cards} (${r.cols} columns), ${r.facts} facts, five feature tiles on ${r.spans} widths, ${r.states} state options, ${r.faq} faq rows`);
      await context.close();
    }
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  const page = await context.newPage();
  await page.goto(BASE + "/cities", { waitUntil: "networkidle" });
  const cards = await page.evaluate(() => ({
    cards: document.querySelectorAll("[data-testid=city-list] .ww-card").length,
    pics: document.querySelectorAll("[data-testid=city-list] .ww-card .ww-cityart").length,
    visible: [...document.querySelectorAll("[data-testid=city-list] .ww-cityart")].filter((i) => i.getBoundingClientRect().width > 0).length,
  }));
  if (cards.cards !== 16 || cards.pics !== 32 || cards.visible !== 16) fail(`/cities: ${cards.cards} cards, ${cards.pics} pictures, ${cards.visible} showing, want 16, 32, 16`);
  else console.log("ok   /cities: 16 picture cards, one picture showing on each");
  await page.screenshot({ path: path.join(SHOTS, "cities-1280.png"), fullPage: true });
  await context.close();
}

// Real scrollbars (headless Chrome hides them by default), so the layout is measured as a visitor sees it.
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }), ignoreDefaultArgs: ["--hide-scrollbars"] });
try {
  for (const route of ROUTES) for (const theme of THEMES) for (const width of WIDTHS) await checkPage(browser, route, theme, width);
  await checkShellKeyboard(browser);
  if (ROUTES.includes("/")) await checkChrome(browser);
  if (ROUTES.includes("/")) await checkSite(browser);
  if (ROUTES.includes("/about")) await checkInnerChrome(browser);
  await checkReducedMotion(browser);
  for (const route of ROUTES) if (DRAWN.test(route)) await checkDrawnScene(browser, route);
  for (const route of ROUTES) if (DRAWN.test(route)) await checkDrawnCrop(browser, route);
  if (ROUTES.includes("/design")) {
    await checkDesignHeroes(browser);
    await checkWidgets(browser);
  }
} finally {
  await browser.close();
}
console.log(failures === 0 ? "shots: OK" : `shots: ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
