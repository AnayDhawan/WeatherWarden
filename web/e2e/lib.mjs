// Shared helpers for the browser tests in web/e2e: server, Chrome, route list, page setup, axe.
// Needs a built site (npm run build) and Chrome. Used by a11y.test.mjs and by the next e2e test.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { parse } from "yaml";

/** The web/ folder (the app root). */
export const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** The two themes, as stored under the localStorage key ww-theme. */
export const THEMES = ["night", "day"];
/** The two widths every page is checked at: desktop and phone. */
export const WIDTHS = [1280, 390];

const APP = path.join(WEB, "src", "app");
const CONFIG = path.join(WEB, "generated", "config");
const AXE = fs.readFileSync(path.join(WEB, "node_modules", "axe-core", "axe.min.js"), "utf-8");
// The dynamic pages this file knows how to expand. A new one makes listRoutes throw, so it cannot be missed.
const DYNAMIC_PAGES = ["[city]", "[city]/[ward]", "docs/[slug]"];
// The static pages that must show a drawn scene (canvas.ww-drawn). Every city and ward page does too: all 16 cities have a scene.
const SCENE_PAGES = ["/dashboard", "/design", "/scenes"];

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

// Every variable named in .env.example plus the rate limiter's two, so the server never sees a real key.
function emptyEnv() {
  const names = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"];
  for (const line of fs.readFileSync(path.join(WEB, ".env.example"), "utf-8").split(/\r?\n/)) {
    const m = /^([A-Z][A-Z0-9_]*)=/.exec(line);
    if (m && !names.includes(m[1])) names.push(m[1]);
  }
  return Object.fromEntries(names.map((n) => [n, ""]));
}

async function waitUntilUp(base, child, log) {
  const end = Date.now() + 60_000;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error(`next start exited with ${child.exitCode}\n${log().slice(-1500)}`);
    try {
      if ((await fetch(base + "/")).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`next start did not answer in 60 s\n${log().slice(-1500)}`);
}

/** Start `next start` on a free port with no keys and no rate limit, wait until it answers. BASE_URL uses a server that is already running. Returns { base, stop }. */
export async function startServer() {
  if (process.env.BASE_URL) return { base: process.env.BASE_URL.replace(/\/$/, ""), stop() {} };
  if (!fs.existsSync(path.join(WEB, ".next", "BUILD_ID"))) throw new Error("no build found: run npm run build in web/ first");
  const port = await freePort();
  const env = { ...process.env, ...emptyEnv(), NEXT_TELEMETRY_DISABLED: "1" };
  delete env.NODE_ENV;
  const nextBin = path.join(WEB, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: WEB, env });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  const stop = () => {
    if (child.exitCode !== null) return;
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
    else child.kill();
  };
  process.on("exit", stop);
  const base = `http://127.0.0.1:${port}`;
  try {
    await waitUntilUp(base, child, () => out);
  } catch (e) {
    stop();
    throw e;
  }
  return { base, stop };
}

/** Chrome with real scrollbars (headless hides them by default), so layout is what a visitor sees. */
export function launchBrowser() {
  return chromium.launch({ channel: "chrome", ignoreDefaultArgs: ["--hide-scrollbars"] });
}

function pageDirs(dir, rel = "") {
  const found = [];
  for (const entry of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (entry.isDirectory()) found.push(...pageDirs(dir, path.join(rel, entry.name)));
    else if (entry.name === "page.tsx") found.push(rel.split(path.sep).join("/"));
  }
  return found;
}

function readYaml(file) {
  return parse(fs.readFileSync(file, "utf-8"));
}

/**
 * Every page to test, as { path, kind, scene }: kind is static, doc, city or ward, and scene is true when the page must draw a scene.
 * Static pages are the page.tsx folders under src/app, docs are the slugs in src/lib/ww/docs.ts that have no page of their own,
 * cities are generated/config/cities, and each city with a ward file gets its first ward (the ward pages share one template).
 */
export function listRoutes() {
  const dirs = pageDirs(APP).filter((d) => !d.split("/").some((s) => s.startsWith("_")));
  const dynamic = dirs.filter((d) => d.includes("["));
  const unknown = dynamic.filter((d) => !DYNAMIC_PAGES.includes(d));
  if (unknown.length) throw new Error(`dynamic page not handled in listRoutes: ${unknown.join(", ")}`);
  const routes = dirs.filter((d) => !d.includes("[")).map((d) => ({ path: "/" + d, kind: "static", scene: SCENE_PAGES.includes("/" + d) }));

  const staticPaths = new Set(routes.map((r) => r.path));
  const docsSource = fs.readFileSync(path.join(WEB, "src", "lib", "ww", "docs.ts"), "utf-8");
  for (const m of docsSource.matchAll(/slug: "([a-z0-9-]+)"/g)) {
    if (!staticPaths.has("/docs/" + m[1])) routes.push({ path: "/docs/" + m[1], kind: "doc", scene: false });
  }

  const cities = fs
    .readdirSync(path.join(CONFIG, "cities"))
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => readYaml(path.join(CONFIG, "cities", f)).slug)
    .sort();
  for (const slug of cities) routes.push({ path: "/" + slug, kind: "city", scene: true });
  for (const slug of cities) {
    const file = path.join(CONFIG, "wards", slug + ".yaml");
    const wards = fs.existsSync(file) ? readYaml(file).wards : [];
    if (wards.length > 0) routes.push({ path: `/${slug}/${wards[0].id}`, kind: "ward", scene: true });
  }
  return routes.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * A fresh Chrome context and page at one width and theme, loaded and settled. Throws unless the page answers 200 in the requested
 * theme (and, with scene: true, has drawn its scene). Requests to other hosts are refused, so a test never touches the network
 * beyond the server. Returns { page, context, errors } where errors holds uncaught page errors.
 */
export async function openPage(browser, base, route, { theme, width, height = 900, reducedMotion = false, scene = false }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reducedMotion ? "reduce" : "no-preference" });
  try {
    await context.addInitScript((t) => {
      try {
        localStorage.setItem("ww-theme", t);
      } catch {
        // storage can be blocked
      }
    }, theme);
    const host = new URL(base).host;
    await context.route((url) => url.protocol.startsWith("http") && url.host !== host, (r) => r.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(base + route, { waitUntil: "networkidle" });
    if (!res || res.status() !== 200) throw new Error(`${route}: expected HTTP 200, got ${res?.status()}`);
    await settle(page, theme, scene);
    return { page, context, errors };
  } catch (e) {
    await context.close();
    throw new Error(`${route} ${theme} ${width}: ${e.message}`);
  }
}

/**
 * Wait until the page is ready: fonts loaded, hydrated in the requested theme (the shell and <html> both say so), and every drawn scene
 * finished (with scene: true there must be at least one). Throws on a timeout, so a page that never gets ready is an error, not a pass.
 */
export async function settle(page, theme, scene = false) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction((t) => document.documentElement.dataset.theme === t && document.querySelector("[data-testid=ww-shell]")?.dataset.theme === t, theme, { timeout: 10_000 });
  await page.waitForFunction(
    (needed) => {
      const canvases = [...document.querySelectorAll("canvas.ww-drawn")];
      return (canvases.length > 0 || !needed) && canvases.every((c) => c.dataset.ready === "1");
    },
    scene,
    { timeout: 10_000 },
  );
  await revealAll(page);
}

/** Show every block the home page holds back until it scrolls into view (Reveal.tsx), so axe and screenshots see real colours. */
export async function revealAll(page) {
  const n = await page.evaluate(() => {
    const els = [...document.querySelectorAll("[data-reveal]")];
    for (const el of els) el.dataset.reveal = "seen";
    return els.length;
  });
  if (n) await page.waitForTimeout(700);
}

/** Run axe (all default rules, real colours) on the page as it is now. Returns [{ id, impact, help, nodes: [{ target, message }] }]. */
export async function runAxe(page) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ content: AXE });
  return page.evaluate(async () => {
    const result = await window.axe.run(document, { resultTypes: ["violations"] });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => ({ target: n.target.join(" "), message: (n.any[0] ?? n.all[0] ?? n.none[0])?.message ?? "" })),
    }));
  });
}
