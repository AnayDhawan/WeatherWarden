#!/usr/bin/env node
// Copies brand and config files into web/, because web/ is the deploy root and cannot see
// ../brand or ../config on Vercel. Node only, no dependencies.
//
//   node scripts/sync.mjs           copy, and remove stray files from the generated folders
//   node scripts/sync.mjs --check   change nothing, exit 1 if any copy differs from its source
//
// The copies are normal files and are meant to be committed. Do not hook this into predev or
// prebuild: a build must not need ../ to exist.
//
// What is copied (the folders marked * are fully owned by this script: stray files in them are
// reported by --check and deleted by a normal run):
//   brand/icons/*, brand/social/og-image.png           -> web/public/
//   brand/backgrounds/png/*                            -> web/public/scenery/        *
//   brand/fonts/**/*.woff2 and each OFL.txt            -> web/public/fonts/          * (no TTF, no README)
//   brand/logo/*.svg                                   -> web/public/brand/logo/     *
//   brand/product/{ward-icons,weather-icons,badges}    -> web/public/brand/product/  * (svg, no _sheet)
//   brand/guidelines/tokens.css                        -> web/tokens.css
//   config/ (not config/ucip-legacy, not .keep)        -> web/generated/config/      *

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");

const TEXT_EXT = new Set([".svg", ".css", ".json", ".yaml", ".yml", ".md", ".txt", ".webmanifest", ".html"]);

/** @type {Array<{ src: string, dst: string }>} */
const pairs = [];
/** @type {string[]} */
const owned = [];

const abs = (rel) => path.join(ROOT, ...rel.split("/"));

function addFile(srcRel, dstRel) {
  pairs.push({ src: abs(srcRel), dst: abs(dstRel) });
}

function walk(dir, base = "") {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else if (e.isFile()) out.push(rel);
  }
  return out.sort();
}

function addDir(srcRel, dstRel, keep = () => true) {
  const files = walk(abs(srcRel));
  if (files.length === 0) throw new Error(`nothing to copy from ${srcRel}`);
  for (const rel of files) {
    if (keep(rel)) addFile(`${srcRel}/${rel}`, `${dstRel}/${rel}`);
  }
}

for (const f of [
  "favicon.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "android-chrome-192.png",
  "android-chrome-512.png",
  "maskable-192.png",
  "maskable-512.png",
  "manifest.webmanifest",
]) {
  addFile(`brand/icons/${f}`, `web/public/${f}`);
}
addFile("brand/social/og-image.png", "web/public/og-image.png");

addDir("brand/backgrounds/png", "web/public/scenery", (r) => r.endsWith(".png"));
owned.push("web/public/scenery");

addDir("brand/fonts", "web/public/fonts", (r) => r.endsWith(".woff2") || path.basename(r) === "OFL.txt");
owned.push("web/public/fonts");

addDir("brand/logo", "web/public/brand/logo", (r) => !r.includes("/") && r.endsWith(".svg"));
for (const sub of ["ward-icons", "weather-icons", "badges"]) {
  addDir(
    `brand/product/${sub}`,
    `web/public/brand/product/${sub}`,
    (r) => !r.includes("/") && r.endsWith(".svg") && !r.startsWith("_")
  );
}
owned.push("web/public/brand");

addFile("brand/guidelines/tokens.css", "web/tokens.css");

addDir("config", "web/generated/config", (r) => !r.startsWith("ucip-legacy/") && path.basename(r) !== ".keep");
owned.push("web/generated/config");

function sameContent(a, b) {
  const x = fs.readFileSync(a);
  const y = fs.readFileSync(b);
  if (x.equals(y)) return true;
  // A git checkout with CRLF conversion must not make --check fail on text files.
  if (!TEXT_EXT.has(path.extname(a).toLowerCase())) return false;
  const norm = (buf) => buf.toString("utf8").split("\r\n").join("\n");
  return norm(x) === norm(y);
}

const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const problems = [];
let copied = 0;
let same = 0;

for (const { src, dst } of pairs) {
  if (!fs.existsSync(src)) {
    problems.push(`missing source: ${rel(src)}`);
    continue;
  }
  if (!fs.existsSync(dst)) {
    problems.push(`missing copy:   ${rel(dst)}`);
  } else if (sameContent(src, dst)) {
    same++;
    continue;
  } else {
    problems.push(`differs:        ${rel(dst)}  (source ${rel(src)})`);
  }
  if (!CHECK && fs.existsSync(src)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    copied++;
  }
}

const expected = new Set(pairs.map((p) => path.resolve(p.dst)));
let removed = 0;
for (const dirRel of owned) {
  for (const f of walk(abs(dirRel))) {
    const p = path.resolve(abs(dirRel), f);
    if (expected.has(p)) continue;
    problems.push(`stray file:     ${rel(p)}`);
    if (!CHECK) {
      fs.unlinkSync(p);
      removed++;
    }
  }
}

const missingSource = problems.filter((p) => p.startsWith("missing source")).length;
if (CHECK) {
  if (problems.length > 0) {
    console.error(`sync:check FAIL (${problems.length} problems)`);
    for (const p of problems) console.error("  " + p);
    console.error("Run `npm run sync` in web/ to fix.");
    process.exit(1);
  }
  console.log(`sync:check OK (${same} files identical to source, no stray files)`);
} else {
  if (missingSource > 0) {
    for (const p of problems.filter((x) => x.startsWith("missing source"))) console.error(p);
    process.exit(2);
  }
  console.log(`sync OK (${copied} copied, ${same} already identical, ${removed} stray removed)`);
}
