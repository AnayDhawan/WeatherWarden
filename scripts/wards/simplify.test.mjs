// Run with: node --test scripts/wards/
// The script must refuse what it cannot match safely, before it writes anything.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCRIPT = path.join(ROOT, "scripts", "wards", "simplify.mjs");
const CREDIT = ["--attribution", "test credit", "--license", "test licence", "--source-url", "https://example.test"];
const run = (args) => spawnSync("node", [SCRIPT, ...args], { encoding: "utf8" });

const square = (gid, x) => ({ type: "Feature", properties: { gid }, geometry: { type: "Polygon", coordinates: [[[x, 0], [x + 1, 0], [x + 1, 1], [x, 1], [x, 0]]] } });
const tmp = (fc) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ww-simplify-"));
  const rel = path.relative(ROOT, path.join(dir, "in.geojson"));
  fs.writeFileSync(path.join(dir, "in.geojson"), JSON.stringify(fc));
  return rel;
};

test("needs the credit, licence and source URL as arguments: nothing about Mumbai is built in", () => {
  const r = run(["mumbai", "data/bmc_wards.geojson"]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /usage/);
});

test("refuses a city whose wards have no gid (Singapore's registry): it would match undefined to undefined", () => {
  const r = run(["singapore", tmp({ type: "FeatureCollection", features: [square(1, 0)] }), ...CREDIT]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /has no gid/);
});

test("refuses an outline without a gid, a repeated gid, an unknown gid and a count mismatch", () => {
  const bad = (features) => run(["mumbai", tmp({ type: "FeatureCollection", features }), ...CREDIT]);
  assert.match(bad([{ ...square(1, 0), properties: {} }]).stderr, /no integer "gid"/);
  assert.match(bad([square(1, 0), square(1, 2)]).stderr, /two outlines carry gid 1/);
  assert.match(bad([square(999, 0)]).stderr, /matches no ward/);
  assert.match(bad([square(1, 0), square(2, 2)]).stderr, /2 outlines for 24 wards/);
});

test("does not touch the committed Mumbai file when it refuses", () => {
  const file = path.join(ROOT, "config", "wards", "geometry", "mumbai.json");
  const before = fs.readFileSync(file, "utf8");
  run(["mumbai", tmp({ type: "FeatureCollection", features: [square(1, 0)] }), ...CREDIT]);
  assert.equal(fs.readFileSync(file, "utf8"), before);
});

test("rebuilding Mumbai from the source gives the committed file (same input, same output)", () => {
  const file = path.join(ROOT, "config", "wards", "geometry", "mumbai.json");
  const before = fs.readFileSync(file, "utf8");
  const meta = JSON.parse(before);
  execFileSync("node", [SCRIPT, "mumbai", "data/bmc_wards.geojson", "--attribution", meta.attribution, "--license", meta.license, "--source-url", meta.source]);
  assert.equal(fs.readFileSync(file, "utf8"), before);
});
