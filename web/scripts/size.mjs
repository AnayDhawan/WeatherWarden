#!/usr/bin/env node
// Budget check: `npm run size`. An enforced check fails the run (exit 1), a PENDING line never does. Limits (gzip): preloaded fonts 70 kB, snapshot JSON 6 kB,
// scene assets 40 kB per city, scene engine chunk 25 kB, city page first-load JS floor + 20 kB (201 kB, BUILD_STATUS Q11, needs a build in .next/).

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KB = 1024;
const gz = (buf) => zlib.gzipSync(buf, { level: 9 }).length;
const results = [];

function check(name, bytes, limitKb, note = "") {
  const ok = bytes <= limitKb * KB;
  results.push({ name, ok, line: `${ok ? "ok     " : "FAIL   "}${name}: ${(bytes / KB).toFixed(1)} kB / ${limitKb} kB${note ? " (" + note + ")" : ""}` });
}
const pending = (name, phase) => results.push({ name, ok: true, line: `pending${" "}${name} (enforced from ${phase})` });

// Fonts: the files the root layout preloads. Faces that are only declared in fonts.css are
// downloaded on use, so they are reported but not counted against the above-the-fold budget.
const layout = fs.readFileSync(path.join(WEB, "src/app/layout.tsx"), "utf8");
const preloaded = [...layout.matchAll(/\/fonts\/[A-Za-z0-9._\-/]+\.woff2/g)].map((m) => m[0]);
const fontBytes = (rel) => fs.readFileSync(path.join(WEB, "public", rel.replace(/^\//, "")));
const uniq = [...new Set(preloaded)];
if (uniq.length === 0) {
  results.push({ name: "fonts", ok: false, line: "FAIL   fonts: no preloaded woff2 found in layout.tsx" });
} else {
  check("fonts preloaded", uniq.reduce((n, f) => n + fontBytes(f).length, 0), 70, `${uniq.length} files, woff2 is already compressed`);
}
const css = fs.readFileSync(path.join(WEB, "src/styles/fonts.css"), "utf8");
const declared = [...new Set([...css.matchAll(/\/fonts\/[A-Za-z0-9._\-/]+\.woff2/g)].map((m) => m[0]))];
const declaredBytes = declared.reduce((n, f) => n + fontBytes(f).length, 0);
results.push({ name: "fonts declared", ok: true, line: `info   fonts declared: ${(declaredBytes / KB).toFixed(1)} kB in ${declared.length} files (loaded on use only)` });

// CitySnapshot JSON
const snapDir = path.join(WEB, "generated", "snapshots");
if (fs.existsSync(snapDir)) {
  for (const f of fs.readdirSync(snapDir).filter((x) => x.endsWith(".json"))) {
    check(`snapshot ${f}`, gz(fs.readFileSync(path.join(snapDir, f))), 6);
  }
}

// Scene assets per city
const sceneRoot = path.join(WEB, "public", "scenes");
if (fs.existsSync(sceneRoot)) {
  for (const d of fs.readdirSync(sceneRoot, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    let total = 0;
    for (const f of fs.readdirSync(path.join(sceneRoot, d.name))) total += gz(fs.readFileSync(path.join(sceneRoot, d.name, f)));
    check(`scene assets ${d.name}`, total, 40);
  }
}

// Scene engine chunk: bundle the public surface of the engine the way a lazy chunk would ship.
try {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ww-size-"));
  const outFile = path.join(tmp, "engine.js");
  const cli = path.join(WEB, "node_modules", "rolldown", "bin", "cli.mjs");
  execFileSync(process.execPath, [cli, path.join(WEB, "src/scenes/index.ts"), "--format", "esm", "--minify", "-o", outFile], { stdio: "pipe" });
  check("scene engine + draw kit chunk", gz(fs.readFileSync(outFile)), 25, "minified, gzip");
  fs.rmSync(tmp, { recursive: true, force: true });
} catch (e) {
  results.push({ name: "scene engine chunk", ok: false, line: `FAIL   scene engine chunk: could not bundle (${String(e.message).slice(0, 120)})` });
}

// Drawn city scenes: the program is the asset. Bundle each city's draw.ts + scene.config.ts alone (the shared draw kit is counted in the engine chunk
// above, so this standalone number is an upper bound) and check it against the 40 kB per-city budget.
try {
  const citiesDir = path.join(WEB, "src", "scenes", "cities");
  const cli = path.join(WEB, "node_modules", "rolldown", "bin", "cli.mjs");
  for (const d of fs.readdirSync(citiesDir, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(citiesDir, e.name, "draw.ts")))) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ww-size-city-"));
    const entry = path.join(tmp, "entry.ts");
    const from = (f) => JSON.stringify(path.join(citiesDir, d.name, f).split(path.sep).join("/"));
    fs.writeFileSync(entry, `export { draw } from ${from("draw.ts")};
export { default as config } from ${from("scene.config.ts")};
`);
    const outFile = path.join(tmp, "city.js");
    execFileSync(process.execPath, [cli, entry, "--format", "esm", "--minify", "-o", outFile], { stdio: "pipe" });
    check(`scene chunk ${d.name} (draw program + kit, no image data)`, gz(fs.readFileSync(outFile)), 40, "minified, gzip");
    fs.rmSync(tmp, { recursive: true, force: true });
  }
} catch (e) {
  results.push({ name: "scene chunks", ok: false, line: `FAIL   scene chunks: could not bundle (${String(e.message).slice(0, 160)})` });
}

// City route first-load JS from the exported HTML of a few built pages.
const appDir = path.join(WEB, ".next", "server", "app");
if (fs.existsSync(appDir)) {
  const chunkDir = path.join(WEB, ".next", "static", "chunks");
  const sizes = new Map();
  const first = (slug) => {
    const f = path.join(appDir, `${slug}.html`);
    if (!fs.existsSync(f)) return null;
    const html = fs.readFileSync(f, "utf8");
    const files = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/([A-Za-z0-9_.\-]+\.js)/g)].map((m) => m[1]))];
    let total = 0;
    for (const c of files) {
      if (!sizes.has(c)) sizes.set(c, gz(fs.readFileSync(path.join(chunkDir, c))));
      total += sizes.get(c);
    }
    return total;
  };
  // Budget decided by the owner (BUILD_STATUS Q11): the framework floor is 180.8 kB gzip (/about, no scene). Hard checks: growth over the floor <= 20 kB
  // and a city-route ceiling of 201 kB. Raise the ceiling only with the floor.
  const floor = first("about");
  if (floor !== null) results.push({ name: "framework floor", ok: true, line: `info   framework floor (/about first-load JS): ${(floor / KB).toFixed(1)} kB gzip` });
  for (const slug of ["mumbai", "singapore", "new-york-city"]) {
    const n = first(slug);
    if (n === null) continue;
    if (floor !== null) check(`city route growth over floor ${slug}`, Math.max(0, n - floor), 20, "gzip, initial chunks; scene chunk is lazy");
    check(`city route first-load JS ${slug}`, n, 201, "gzip, floor + 20 kB");
  }
} else {
  pending("city route first-load JS <= 201 kB gzip", "next build output (run npm run build first)");
}

for (const r of results) console.log(r.line);
if (results.some((r) => !r.ok)) {
  console.error("size: budget failed");
  process.exit(1);
}
console.log("size: OK");
