#!/usr/bin/env node
/**
 * McMurdo polar sheets, through the real /scenes preview page: for local solar noon and local solar midnight on 2026-06-21 and 2026-12-21
 * the page is opened with ?city=mcmurdo-antarctica&at=<ISO UTC>, and the scene frame is saved to
 * ../_shots/scenes/mcmurdo-antarctica-polar-{jun-noon,jun-midnight,dec-noon,dec-midnight}.png.
 * Needs a running server (`npm run build && npm start`) and Chrome.   BASE_URL=http://localhost:3000 node scripts/polar.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { sunAltitudeDeg } from "../src/lib/sky/sun.ts";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "_shots", "scenes");
const LAT = -77.84114;
const LON = 166.75272;

function extremes(date) {
  const t0 = Date.parse(`${date}T00:00:00Z`);
  let hi = { alt: -Infinity, at: 0 };
  let lo = { alt: Infinity, at: 0 };
  for (let m = 0; m < 24 * 60; m++) {
    const at = t0 + m * 60_000;
    const alt = sunAltitudeDeg(new Date(at), LAT, LON);
    if (alt > hi.alt) hi = { alt, at };
    if (alt < lo.alt) lo = { alt, at };
  }
  return { noon: hi, midnight: lo };
}

const SHEETS = [
  ["jun-noon", "2026-06-21", "noon"],
  ["jun-midnight", "2026-06-21", "midnight"],
  ["dec-noon", "2026-12-21", "noon"],
  ["dec-midnight", "2026-12-21", "midnight"],
];
fs.mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
let failures = 0;
try {
  for (const [name, date, which] of SHEETS) {
    const e = extremes(date)[which === "noon" ? "noon" : "midnight"];
    const iso = new Date(e.at).toISOString().replace(/\.\d+Z$/, "Z");
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    await page.goto(`${BASE}/scenes?city=mcmurdo-antarctica&at=${encodeURIComponent(iso)}`, { waitUntil: "networkidle" });
    await page.waitForSelector('canvas.ww-drawn[data-ready="1"]', { timeout: 10000 });
    const fig = page.getByTestId("scene");
    await fig.screenshot({ path: path.join(SHOTS, `mcmurdo-antarctica-polar-${name}.png`) });
    console.log(`ok   ${name}: ${iso}, sun altitude ${e.alt.toFixed(1)} deg`);
    await page.context().close();
  }
} catch (err) {
  failures++;
  console.log(`FAIL ${err.message}`);
} finally {
  await browser.close();
}
process.exit(failures ? 1 : 0);
