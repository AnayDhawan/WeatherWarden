// @vitest-environment node
// The shipped ward outlines are sound: one outline per registry ward, no ring crosses itself, and no two wards overlap.
import { describe, expect, it } from "vitest";
import { loadWardGeometry, loadWards } from "../ww/config";
import { inMultiPolygon } from "./pointInPolygon";

type Pt = number[];
const rings = (slug: string) => loadWardGeometry(slug).flatMap((w) => w.polygons.flatMap((p) => p.map((r) => ({ id: w.id, r }))));
const o = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
const crosses = (a: Pt, b: Pt, c: Pt, d: Pt) => o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;

describe("Mumbai ward outlines", () => {
  const geo = loadWardGeometry("mumbai");

  it("has exactly one outline for each of the 24 registry wards", () => {
    expect(geo.map((g) => g.id).sort()).toEqual(loadWards("mumbai").map((w) => w.id).sort());
  });

  it("no ring crosses itself", () => {
    const bad: string[] = [];
    for (const { id, r } of rings("mumbai")) {
      const n = r.length - 1;
      for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && crosses(r[i], r[i + 1], r[j], r[j + 1])) bad.push(`${id}@${r[i]}`);
    }
    expect(bad).toEqual([]);
  });

  it("no two rings cross each other", () => {
    const segs = rings("mumbai").flatMap(({ id, r }) => r.slice(0, -1).map((p, i) => ({ id, a: p, b: r[i + 1] })));
    const bad: string[] = [];
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) if (segs[i].id !== segs[j].id && crosses(segs[i].a, segs[i].b, segs[j].a, segs[j].b)) bad.push(`${segs[i].id}/${segs[j].id}`);
    expect(bad).toEqual([]);
  });

  it("no point of the city is in two wards (50,000 points over the outline's box)", () => {
    let seed = 5;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    let inTwo = 0;
    let inside = 0;
    for (let k = 0; k < 50_000; k++) {
      const lon = 72.776 + rnd() * 0.204;
      const lat = 18.894 + rnd() * 0.376;
      const hits = geo.filter((w) => inMultiPolygon(lon, lat, w.polygons)).length;
      if (hits > 0) inside++;
      if (hits > 1) inTwo++;
    }
    expect(inside).toBeGreaterThan(20_000);
    expect(inTwo).toBe(0);
  });

  it("carries its credit and licence inside the file", async () => {
    const raw = JSON.parse((await import("node:fs")).readFileSync(`${process.cwd()}/generated/config/wards/geometry/mumbai.json`, "utf8"));
    expect(raw.attribution).toContain("DataMeet");
    expect(raw.license).toContain("CC BY-SA 2.5 India");
    expect(raw.source).toMatch(/^https:\/\/github\.com\/datameet\//);
  });
});
