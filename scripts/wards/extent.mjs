#!/usr/bin/env node
// Prints how far the farthest vertex of a polygon file is from a point, in km, for the city's extent_km (rounded up).
//   node scripts/wards/extent.mjs 1.28967 103.85007 path/to/outlines.geojson
import fs from "node:fs";

const [lat, lon, file] = process.argv.slice(2);
if (!lat || !lon || !file) throw new Error("usage: node scripts/wards/extent.mjs <lat> <lon> <geojson>");
const rad = Math.PI / 180;
const km = (a, b, c, d) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin(((c - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2));
let max = 0;
const walk = (c) => (typeof c[0] === "number" ? (max = Math.max(max, km(+lat, +lon, c[1], c[0]))) : c.forEach(walk));
for (const f of JSON.parse(fs.readFileSync(file, "utf8")).features) walk(f.geometry.coordinates);
console.log(`${max.toFixed(1)} km, extent_km ${Math.ceil(max)}`);
