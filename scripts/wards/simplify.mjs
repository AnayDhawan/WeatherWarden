#!/usr/bin/env node
// Builds config/wards/geometry/<city>.json from a source ward polygon file, keeping shared boundaries identical in both neighbours.
//   node scripts/wards/simplify.mjs mumbai data/bmc_wards.geojson --attribution "..." --license "..." --source-url "..."
// Wards are matched to outlines by `gid` (the registry's gid and the feature's `gid` property; --gid-property names another property).
// It refuses a ward or outline without a gid, a repeated gid, and a count mismatch. Then run `npm run sync` in web/. Needs web/node_modules (yaml).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { parse } = createRequire(path.join(ROOT, "web", "package.json"))("yaml");
const TOLERANCE_DEG = 0.00045; // about 50 m

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const attribution = flag("attribution");
const license = flag("license");
const sourceUrl = flag("source-url");
const gidProperty = flag("gid-property") ?? "gid";
const [city, source] = args;
if (!city || !source || !attribution || !license || !sourceUrl) {
  throw new Error('usage: node scripts/wards/simplify.mjs <city> <source geojson> --attribution "..." --license "..." --source-url "..." [--gid-property gid]');
}

const polygons = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
const wards = parse(fs.readFileSync(path.join(ROOT, "config", "wards", `${city}.yaml`), "utf8")).wards;
const gj = JSON.parse(fs.readFileSync(path.join(ROOT, source), "utf8"));

// ---- match outlines to wards, refusing anything ambiguous
const byGid = new Map();
for (const w of wards) {
  if (!Number.isInteger(w.gid)) throw new Error(`ward "${w.id}" in config/wards/${city}.yaml has no gid: outlines are matched by gid, nothing is matched by position or by undefined`);
  if (byGid.has(w.gid)) throw new Error(`gid ${w.gid} is used by two wards`);
  byGid.set(w.gid, w);
}
const seen = new Set();
for (const f of gj.features) {
  const g = f.properties?.[gidProperty];
  if (!Number.isInteger(g)) throw new Error(`an outline has no integer "${gidProperty}" property`);
  if (seen.has(g)) throw new Error(`two outlines carry ${gidProperty} ${g}`);
  seen.add(g);
  if (!byGid.has(g)) throw new Error(`outline ${gidProperty} ${g} matches no ward in config/wards/${city}.yaml`);
}
if (gj.features.length !== wards.length) throw new Error(`${gj.features.length} outlines for ${wards.length} wards`);

// ---- chains: runs of vertices with the same set of owning wards, so a boundary shared by two wards is simplified once, the same way for both
const ownersOf = new Map();
gj.features.forEach((f, i) => polygons(f.geometry).forEach((p) => p.forEach((r) => r.slice(0, -1).forEach((pt) => {
  const k = `${pt[0]},${pt[1]}`;
  if (!ownersOf.has(k)) ownersOf.set(k, new Set());
  ownersOf.get(k).add(i);
}))));
const keyOf = (pt) => [...ownersOf.get(`${pt[0]},${pt[1]}`)].sort((a, b) => a - b).join("+");

function splitRing(ring) {
  const pts = ring.slice(0, -1);
  const n = pts.length;
  const keys = pts.map(keyOf);
  let breaks = [];
  for (let i = 0; i < n; i++) if (keys[i] !== keys[(i + n - 1) % n] || keys[i] !== keys[(i + 1) % n]) breaks.push(i);
  if (breaks.length === 0) breaks = [0, Math.floor(n / 2)]; // a ring owned by one ward only
  const chains = [];
  for (let b = 0; b < breaks.length; b++) {
    const from = breaks[b];
    const to = breaks[(b + 1) % breaks.length];
    const chain = [];
    for (let i = from; ; i = (i + 1) % n) {
      chain.push(pts[i]);
      if (i === to && chain.length > 1) break;
    }
    chains.push(chain);
  }
  return chains;
}

const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];
const chainId = (c) => (cmp(c[0], c[c.length - 1]) <= 0 ? c : [...c].reverse()).map((p) => p.join(",")).join(";");

function distToSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
function dp(points, tol) {
  if (points.length < 3) return points;
  let far = 0;
  let at = -1;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distToSegment(points[i], points[0], points[points.length - 1]);
    if (d > far) {
      far = d;
      at = i;
    }
  }
  if (far <= tol) return [points[0], points[points.length - 1]];
  return [...dp(points.slice(0, at + 1), tol).slice(0, -1), ...dp(points.slice(at), tol)];
}
/** Same result whichever way the chain is walked, so both neighbours of a shared boundary get the same line. */
function simplifyChain(chain, tol) {
  const forward = cmp(chain[0], chain[chain.length - 1]) <= 0;
  const oriented = forward ? chain : [...chain].reverse();
  const out = dp(oriented, tol);
  return forward ? out : out.reverse();
}

// ---- build, then halve the tolerance of any chain that crosses another until nothing crosses
const rings = []; // { ward index, chains: [{id, pts}] }
gj.features.forEach((f, i) => polygons(f.geometry).forEach((p) => p.forEach((r, k) => rings.push({ ward: i, hole: k > 0, chains: splitRing(r).map((c) => ({ id: chainId(c), raw: c })) }))));
const tolOf = new Map();
const round5 = (pt) => [Math.round(pt[0] * 1e5) / 1e5, Math.round(pt[1] * 1e5) / 1e5];

function assemble() {
  return rings.map((r) => {
    const pts = [];
    for (const c of r.chains) {
      const s = simplifyChain(c.raw, tolOf.get(c.id) ?? TOLERANCE_DEG).map(round5);
      c.simple = s;
      pts.push(...s.slice(0, -1));
    }
    return { ...r, ring: [...pts, pts[0]] };
  });
}
function cross(a, b, c, d) {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
function findCrossings(built) {
  const segs = [];
  built.forEach((r, ri) => {
    let ci = 0;
    let used = 0;
    for (let i = 0; i < r.ring.length - 1; i++) {
      while (used + r.chains[ci].simple.length - 1 <= i) {
        used += r.chains[ci].simple.length - 1;
        ci++;
      }
      segs.push({ a: r.ring[i], b: r.ring[i + 1], id: r.chains[ci].id });
    }
  });
  const bad = new Set();
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const s = segs[i];
      const t = segs[j];
      if (cross(s.a, s.b, t.a, t.b)) {
        bad.add(s.id);
        bad.add(t.id);
      }
    }
  return bad;
}
let built = assemble();
let rounds = 0;
for (let bad = findCrossings(built); bad.size > 0; bad = findCrossings(built)) {
  if (++rounds > 10) throw new Error("outlines still cross after 10 rounds of a finer tolerance");
  for (const id of bad) tolOf.set(id, (tolOf.get(id) ?? TOLERANCE_DEG) / 2);
  built = assemble();
}

const byWard = new Map();
for (const r of built) {
  if (r.ring.length < 4) throw new Error("a ring collapsed below 3 points");
  if (!byWard.has(r.ward)) byWard.set(r.ward, []);
  const polys = byWard.get(r.ward);
  if (!r.hole) polys.push([r.ring]);
  else polys[polys.length - 1].push(r.ring);
}
const features = gj.features.map((f, i) => ({
  type: "Feature",
  properties: { id: byGid.get(f.properties[gidProperty]).id },
  geometry: { type: "MultiPolygon", coordinates: byWard.get(i) },
}));
const ids = features.map((f) => f.properties.id);
if (new Set(ids).size !== ids.length) throw new Error("two outlines ended up with the same ward id");

const out = { type: "FeatureCollection", attribution, license, source: sourceUrl, features };
const dst = path.join(ROOT, "config", "wards", "geometry", `${city}.json`);
fs.writeFileSync(dst, `${JSON.stringify(out)}\n`);
console.log(`${dst}: ${features.length} wards, ${(fs.statSync(dst).size / 1024).toFixed(1)} kB, ${rounds} tolerance rounds`);
