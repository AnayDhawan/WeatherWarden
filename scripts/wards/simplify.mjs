#!/usr/bin/env node
// Builds config/wards/geometry/<city>.json from a source ward polygon file: Douglas-Peucker at about 50 m, 5 decimals, ids from config/wards/<city>.yaml.
//   node scripts/wards/simplify.mjs mumbai data/bmc_wards.geojson
// Then run `npm run sync` in web/. Needs the "yaml" package from web/node_modules, so run it after `npm ci`.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { parse } = createRequire(path.join(ROOT, "web", "package.json"))("yaml");
const TOLERANCE_DEG = 0.00045;

const [city, source] = process.argv.slice(2);
if (!city || !source) throw new Error("usage: node scripts/wards/simplify.mjs <city> <source geojson>");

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

function ring(r) {
  const open = r.slice(0, -1);
  const kept = dp([...open, open[0]], TOLERANCE_DEG).slice(0, -1);
  if (kept.length < 3) return null;
  const rounded = kept.map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]);
  return [...rounded, rounded[0]];
}

const polygons = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
const wards = parse(fs.readFileSync(path.join(ROOT, "config", "wards", `${city}.yaml`), "utf8")).wards;
const gj = JSON.parse(fs.readFileSync(path.join(ROOT, source), "utf8"));

const features = gj.features.map((f) => {
  const ward = wards.find((w) => w.gid === f.properties.gid);
  if (!ward) throw new Error(`no ward with gid ${f.properties.gid} in config/wards/${city}.yaml`);
  const rings = polygons(f.geometry).map((poly) => poly.map(ring).filter(Boolean)).filter((p) => p.length > 0 && p[0]);
  return { type: "Feature", properties: { id: ward.id }, geometry: { type: "MultiPolygon", coordinates: rings } };
});
if (features.length !== wards.length) throw new Error(`${features.length} polygons for ${wards.length} wards`);

const out = {
  type: "FeatureCollection",
  attribution: "Mumbai Municipal Data by DataMeet India community, Brihanmumbai Municipal Corporation wards, simplified to about 50 m by WeatherWarden",
  license: "CC BY-SA 2.5 India (https://creativecommons.org/licenses/by-sa/2.5/in/)",
  source: "https://github.com/datameet/Municipal_Spatial_Data/tree/master/Mumbai",
  features,
};
const dst = path.join(ROOT, "config", "wards", "geometry", `${city}.json`);
fs.writeFileSync(dst, `${JSON.stringify(out)}\n`);
console.log(`${dst}: ${features.length} wards, ${(fs.statSync(dst).size / 1024).toFixed(1)} kB`);
