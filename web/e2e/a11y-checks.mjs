// The accessibility checks behind a11y.test.mjs: axe, keyboard only, reduced motion.
// Each check takes a loaded page and returns findings: { check, selector, detail }.
import { runAxe } from "./lib.mjs";

/** Defines window.__kb in the page: the Tab stops a visitor should reach, and a snapshot of the focused element after each Tab. */
function installHelpers() {
  const TABBABLE =
    'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [tabindex], [contenteditable]:not([contenteditable="false"]), audio[controls], video[controls]';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const isVisible = (el) => el.getClientRects().length > 0 && el.checkVisibility({ visibilityProperty: true });
  const selectorOf = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + [...el.classList].slice(0, 2).map((c) => "." + c).join("");
  const textOf = (el) => (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
  const outlineShown = (c) => c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0 && !/transparent|, 0\)|\/ 0\)/.test(c.outlineColor);
  const opacityOf = (el) => {
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
    return o;
  };
  // let a finite transition finish and the scroll stop before measuring
  const settle = async () => {
    const finite = document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations !== Infinity);
    await Promise.race([Promise.all(finite.map((a) => a.finished.catch(() => {}))), wait(400)]);
    let y = -1;
    for (let i = 0; i < 20 && y !== window.scrollY; i++) {
      y = window.scrollY;
      await wait(20);
    }
  };

  const kb = { stops: [], reached: new Set(), first: null, last: null, selectorOf };

  // a radio group is one stop: the checked radio, or the first one when none is checked
  kb.tabbable = () =>
    [...document.querySelectorAll(TABBABLE)].filter((el) => {
      if (el.disabled || el.tabIndex < 0 || el.closest("[inert]") || !isVisible(el)) return false;
      if (el.tagName === "SUMMARY") return el === el.parentElement?.querySelector(":scope > summary");
      if (el.type === "radio" && el.name) {
        const group = [...document.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`)].filter((r) => r.form === el.form && !r.disabled && isVisible(r));
        return el === (group.find((r) => r.checked) ?? group[0]);
      }
      return true;
    });

  kb.expected = kb.tabbable();
  // a widget root that hands focus to an item inside it (a tab list) counts as reached
  kb.missing = () => kb.expected.filter((el) => ![...kb.reached].some((r) => el.contains(r))).map((el) => ({ selector: selectorOf(el), text: textOf(el) }));

  kb.step = async () => {
    await settle();
    const el = document.activeElement;
    const out = { cur: null, stuck: false, wrapped: false };
    if (!el || el === document.body || el === document.documentElement) return out;
    if (kb.last === el) {
      out.stuck = true;
      return out;
    }
    if (kb.first === el) {
      out.wrapped = true;
      return out;
    }
    const r = el.getBoundingClientRect();
    const x0 = Math.max(r.left, 0);
    const x1 = Math.min(r.right, document.documentElement.clientWidth);
    const y0 = Math.max(r.top, 0);
    const y1 = Math.min(r.bottom, window.innerHeight);
    const inView = x1 > x0 && y1 > y0;
    const hit = inView ? document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2) : null;
    const related = (e) => el.contains(e) || e.contains(el) || Boolean(el.closest("label")?.contains(e));
    const pad = 8;
    out.cur = {
      selector: selectorOf(el),
      text: textOf(el),
      top: r.top + window.scrollY,
      bottom: r.bottom + window.scrollY,
      left: r.left,
      right: r.right,
      inView,
      obscuredBy: hit && !related(hit) ? selectorOf(hit) : null,
      // the element's own outline, when the element can be seen; anything else is judged by pixels
      ring: outlineShown(getComputedStyle(el)) && opacityOf(el) > 0 && Math.min(r.width, r.height) > 1,
      clip: { x: Math.max(0, x0 - pad), y: Math.max(0, y0 - pad), width: Math.min(x1 + pad, document.documentElement.clientWidth) - Math.max(0, x0 - pad), height: Math.min(y1 + pad, window.innerHeight) - Math.max(0, y0 - pad) },
    };
    if (!kb.first) kb.first = el;
    kb.stops.push(el);
    kb.reached.add(el);
    kb.last = el;
    return out;
  };

  // take focus off the focused element and give it back, so the page can be photographed without the ring
  kb.blur = () => {
    kb.held = document.activeElement;
    kb.held.blur();
  };
  kb.restore = () => kb.held.focus({ preventScroll: true });

  // focus the last stop, press Shift+Tab from node, then ask whether focus landed on the stop before it
  kb.focusLast = () => kb.stops[kb.stops.length - 1].focus();
  kb.backOk = () => document.activeElement === kb.stops[kb.stops.length - 2];

  // containers whose CSS order or reverse direction shows controls in another order than the source, so Tab goes against what the eye sees
  kb.reordered = () => {
    const found = [];
    for (const parent of document.querySelectorAll("body *")) {
      const c = getComputedStyle(parent);
      if (!/flex|grid/.test(c.display)) continue;
      const kids = [...parent.children].filter((k) => getComputedStyle(k).display !== "none");
      const orders = kids.map((k) => parseInt(getComputedStyle(k).order, 10));
      const reversed = c.flexDirection.includes("reverse");
      if (!reversed && orders.every((o) => o === 0)) continue;
      const holders = kids.map((k, i) => ({ k, o: orders[i], i })).filter((x) => x.k.matches(TABBABLE) || x.k.querySelector(TABBABLE));
      if (holders.length < 2) continue;
      const shown = [...holders].sort((a, b) => a.o - b.o || a.i - b.i);
      if (reversed) shown.reverse();
      if (shown.some((x, n) => x !== holders[n])) {
        found.push({ selector: selectorOf(parent), source: holders.map((x) => textOf(x.k)).join(" | "), shown: shown.map((x) => textOf(x.k)).join(" | ") });
      }
    }
    return found;
  };

  window.__kb = kb;
}

/** Axe, every default rule, on the page as it is now. One finding per failing element. */
export async function checkAxe(page) {
  const findings = [];
  for (const v of await runAxe(page)) {
    for (const n of v.nodes) findings.push({ check: "axe:" + v.id, selector: n.target, detail: `${v.impact}: ${v.help}. ${n.message}` });
  }
  return findings;
}

/** The first Tab stop is a skip link to main, and Enter moves focus into main. Run on a freshly loaded page. */
export async function checkSkipLink(page) {
  const findings = [];
  const fail = (selector, detail) => findings.push({ check: "keyboard:skip-link", selector, detail });
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => {
    const a = document.activeElement;
    const href = a?.getAttribute?.("href") ?? "";
    const target = href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
    return { tag: a?.tagName ?? "none", text: (a?.textContent ?? "").trim().slice(0, 40), href, hasTarget: Boolean(target), targetIsMain: Boolean(target && (target.tagName === "MAIN" || target.getAttribute("role") === "main")) };
  });
  if (!first.href.startsWith("#")) {
    fail(first.tag, `the first Tab stop is "${first.text}", not a skip link`);
    return findings;
  }
  if (!first.hasTarget) fail(`a[href="${first.href}"]`, "the skip link points at an element that does not exist");
  else if (!first.targetIsMain) fail(`a[href="${first.href}"]`, "the skip link does not point at the main landmark");
  await page.keyboard.press("Enter");
  const inMain = await page.evaluate(() => Boolean(document.activeElement?.closest("main, [role=main]")));
  if (!inMain) fail(`a[href="${first.href}"]`, "after Enter on the skip link, focus is not in main");
  await page.keyboard.press("Tab");
  const afterMain = await page.evaluate(() => {
    const main = document.querySelector("main, [role=main]");
    const a = document.activeElement;
    return Boolean(main && a && (main.contains(a) || main.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  if (!afterMain) fail(`a[href="${first.href}"]`, "after the skip link, Tab goes back above main");
  return findings;
}

// Photograph the focused element's surroundings with and without focus; the ring is visible when the pixels differ.
async function focusChangesPixels(page, clip) {
  const focused = await page.screenshot({ clip });
  await page.evaluate(() => window.__kb.blur());
  const plain = await page.screenshot({ clip });
  await page.evaluate(() => window.__kb.restore());
  return !focused.equals(plain);
}

/** Tab through the whole page from the top: visible focus ring, focus on screen and not covered, sensible order, no trap, nothing unreachable. */
export async function checkKeyboard(page) {
  const findings = [];
  const add = (check, selector, detail) => findings.push({ check: "keyboard:" + check, selector, detail });
  await page.addStyleTag({ content: "html { scroll-behavior: auto !important; }" });
  await page.evaluate(installHelpers);
  const expected = await page.evaluate(() => window.__kb.expected.length);
  const limit = expected + 30;
  let ended = false;
  let last = null;
  for (let i = 0; i < limit && !ended; i++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(() => window.__kb.step());
    if (s.stuck) {
      add("trap", last?.selector ?? "body", `focus stays on "${last?.text}" when Tab is pressed`);
      ended = true;
    } else if (!s.cur || s.wrapped) {
      ended = true;
    } else {
      const c = s.cur;
      if (!c.inView) add("focus-offscreen", c.selector, `"${c.text}" has focus but is outside the window`);
      else if (c.obscuredBy) add("focus-covered", c.selector, `"${c.text}" has focus but ${c.obscuredBy} is drawn over it`);
      if (c.inView && !c.ring && !(await focusChangesPixels(page, c.clip))) add("focus-ring", c.selector, `no visible focus indicator on "${c.text}"`);
      if (last && c.bottom <= last.top && c.left < last.right) add("order", c.selector, `focus moves up the page from "${last.text}" to "${c.text}"`);
      last = c;
    }
  }
  if (!ended) add("trap", last?.selector ?? "body", `Tab did not leave the page after ${limit} presses`);
  for (const r of await page.evaluate(() => window.__kb.reordered())) add("order", r.selector, `source order is "${r.source}" but CSS shows "${r.shown}"`);
  for (const m of await page.evaluate(() => window.__kb.missing())) add("unreachable", m.selector, `"${m.text}" is a control but Tab never reached it`);

  const stops = await page.evaluate(() => window.__kb.stops.length);
  if (stops >= 2) {
    await page.evaluate(() => window.__kb.focusLast());
    await page.keyboard.press("Shift+Tab");
    if (!(await page.evaluate(() => window.__kb.backOk()))) add("trap", last?.selector ?? "body", "Shift+Tab from the last stop does not go to the stop before it");
  }
  return findings;
}

/** From the keyboard: the theme control picks a theme with Space and the arrow keys, details open and close, and any popup closes on Escape. */
export async function checkControls(page) {
  const findings = [];
  const add = (check, selector, detail) => findings.push({ check: "keyboard:" + check, selector, detail });
  await page.evaluate(installHelpers);

  // the theme control is three radios: Space on a focused one picks it, the arrow keys move the pick along the group
  {
    const selector = "[data-testid=theme-toggle]";
    if ((await page.locator(selector).count()) === 0) add("theme-toggle", selector, "the theme control is missing");
    else {
      const read = async () => {
        await page.waitForTimeout(100);
        return page.evaluate(() => ({
          shell: document.querySelector("[data-testid=ww-shell]").dataset.theme,
          html: document.documentElement.dataset.theme,
          picked: [...document.querySelectorAll("[data-testid=theme-toggle] input")].filter((i) => i.checked).map((i) => i.value).join(","),
        }));
      };
      await page.locator("[data-testid=theme-day]").focus();
      await page.keyboard.press("Space");
      const afterSpace = await read();
      await page.keyboard.press("ArrowRight");
      const afterArrow = await read();
      if (afterSpace.shell !== "day" || afterSpace.picked !== "day") add("theme-toggle", selector, `Space on the day radio leaves the page on ${afterSpace.shell} with ${afterSpace.picked} picked`);
      else if (afterSpace.html !== afterSpace.shell) add("theme-toggle", selector, `after Space the page says ${afterSpace.shell} but html says ${afterSpace.html}`);
      if (afterArrow.shell !== "night" || afterArrow.picked !== "night" || afterArrow.html !== "night") add("theme-toggle", selector, `ArrowRight from day gives ${afterArrow.shell} (html ${afterArrow.html}, picked ${afterArrow.picked}), want night`);
    }
  }

  const summaries = page.locator("summary:visible");
  for (let i = 0; i < (await summaries.count()); i++) {
    const summary = summaries.nth(i);
    const isOpen = () => summary.evaluate((el) => el.parentElement.open);
    const selector = await summary.evaluate((el) => window.__kb.selectorOf(el.parentElement) + " > summary");
    const was = await isOpen();
    await summary.focus();
    await page.keyboard.press("Enter");
    const toggled = (await isOpen()) !== was;
    await page.keyboard.press("Enter");
    if (!toggled || (await isOpen()) !== was) add("disclosure", selector, "Enter does not open and close the details");
  }

  const popups = "[role=dialog], [role=menu], [role=listbox], dialog[open]";
  const triggers = page.locator('[aria-haspopup]:not([aria-haspopup="false"]), button[aria-expanded]');
  for (let i = 0; i < (await triggers.count()); i++) {
    const trigger = triggers.nth(i);
    const selector = await trigger.evaluate((el) => window.__kb.selectorOf(el));
    const isOpen = async () => {
      const shown = await page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.checkVisibility()), popups);
      return shown || (await trigger.getAttribute("aria-expanded")) === "true";
    };
    await trigger.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(150);
    if (!(await isOpen())) continue;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);
    if (await isOpen()) add("escape", selector, "Escape does not close it");
    else if (!(await trigger.evaluate((el) => el === document.activeElement))) add("escape", selector, "after Escape, focus does not return to the control that opened it");
  }
  return findings;
}

/** What moves on the page right now: running animations, infinite and long CSS motion, canvas pictures, media and SVG animation. */
function readMotion() {
  const selectorOf = (el) => (el ? window.__kb.selectorOf(el) : "page");
  const seconds = (list) => Math.max(...list.split(",").map((v) => parseFloat(v)));
  const out = { running: [], infinite: new Set(), transitions: new Set(), canvases: [], media: [], smil: 0, textHidden: new Set() };
  for (const a of document.getAnimations()) {
    if (a.playState === "running") out.running.push(`${selectorOf(a.effect?.target)} ${a.animationName ?? a.transitionProperty ?? "animation"}`);
  }
  for (const el of document.querySelectorAll("*")) {
    const c = getComputedStyle(el);
    if (c.animationName !== "none" && c.animationIterationCount.includes("infinite") && seconds(c.animationDuration) > 0.001) out.infinite.add(`${selectorOf(el)} ${c.animationName}`);
    if (c.transitionProperty !== "none" && seconds(c.transitionDuration) > 0.001) out.transitions.add(selectorOf(el));
  }
  for (const canvas of document.querySelectorAll("canvas")) {
    const ctx = canvas.getContext("2d");
    const seen = new Set();
    if (ctx && canvas.width > 0 && canvas.height > 0) {
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < d.length; i += 4) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    }
    out.canvases.push({ selector: selectorOf(canvas), readable: Boolean(ctx), data: ctx ? canvas.toDataURL() : "", colours: seen.size, drawn: canvas.classList.contains("ww-drawn") });
  }
  for (const m of document.querySelectorAll("video, audio")) if (m.autoplay || !m.paused) out.media.push(selectorOf(m));
  for (const img of document.querySelectorAll("img")) if (/\.(gif|apng)(\?|$)/i.test(img.getAttribute("src") ?? "")) out.media.push(selectorOf(img));
  out.smil = document.querySelectorAll("animate, animateTransform, animateMotion").length;
  // text that stays at opacity 0 because its reveal animation is off would leave the page unusable
  for (const el of document.querySelectorAll("main *")) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity);
    if (o === 0 && el.getClientRects().length > 0) out.textHidden.add(selectorOf(el));
  }
  return { ...out, infinite: [...out.infinite], transitions: [...out.transitions], textHidden: [...out.textHidden] };
}

// A drawn scene with fewer colours than this is blank; the same limit as web/scripts/shots.mjs (checkDrawnScene).
const MIN_SCENE_COLOURS = 20;

/**
 * With prefers-reduced-motion: nothing keeps animating between two reads 1.5 s apart, and the page is still usable. Needs a page opened
 * with reducedMotion. With scene: true the page must also hold at least one drawn scene that is not blank.
 */
export async function checkReducedMotion(page, errors, { scene = false } = {}) {
  const findings = [];
  const add = (check, selector, detail) => findings.push({ check: "motion:" + check, selector, detail });
  await page.evaluate(installHelpers);
  const a = await page.evaluate(readMotion);
  await page.waitForTimeout(1500);
  const b = await page.evaluate(readMotion);

  for (const name of a.running.filter((n) => b.running.includes(n))) add("running", name.split(" ")[0], `still animating after 1.5 s: ${name}`);
  for (const name of b.infinite) add("infinite", name.split(" ")[0], `infinite CSS animation declared: ${name}`);
  for (const sel of b.transitions) add("transition", sel, "has a CSS transition longer than 1 ms");
  if (a.canvases.length !== b.canvases.length) add("canvas", "canvas", `the number of canvases changed from ${a.canvases.length} to ${b.canvases.length}`);
  else {
    a.canvases.forEach((c, i) => {
      if (!c.readable) add("canvas-unreadable", c.selector, "no 2D context, so the picture cannot be compared (WebGL?)");
      else if (c.data !== b.canvases[i].data) add("canvas", c.selector, "the picture changed between two reads 1.5 s apart");
    });
  }
  const drawn = b.canvases.filter((c) => c.drawn);
  if (scene && drawn.length === 0) add("no-scene", "canvas.ww-drawn", "the page should show a drawn scene but has none");
  for (const c of drawn) if (c.colours < MIN_SCENE_COLOURS) add("blank-canvas", c.selector, `the drawn scene holds only ${c.colours} colours`);
  for (const sel of b.media) add("media", sel, "plays by itself or is an animated image");
  if (b.smil > 0) add("smil", "svg", `${b.smil} SVG animate elements`);

  const usable = await page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const main = document.querySelector("main");
    return { h1: Boolean(h1 && h1.getClientRects().length > 0 && (h1.textContent.trim() || h1.querySelector("img")?.alt)), text: (main?.innerText ?? "").trim().length };
  });
  if (!usable.h1) add("unusable", "h1", "no visible heading");
  if (usable.text === 0) add("unusable", "main", "main has no text");
  for (const sel of b.textHidden) add("unusable", sel, "text is fully transparent");
  for (const e of errors) add("unusable", "page", `uncaught error: ${e}`);
  return findings;
}
