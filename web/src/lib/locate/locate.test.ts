// @vitest-environment node
import { describe, expect, it } from "vitest";
import { distanceKm, locate, roundCoord, type LocateData } from "./locate";
import { inMultiPolygon } from "./pointInPolygon";

const square = (x: number, y: number, s: number) => [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]];
const DATA: LocateData = {
  cities: [
    { slug: "alpha", lat: 10, lon: 10, radiusKm: 20 },
    { slug: "beta", lat: 40, lon: 40, radiusKm: 20 },
  ],
  wards: (slug) => (slug === "alpha" ? [{ id: "W1", name: "W/1", polygons: [square(9.9, 9.9, 0.1)] }, { id: "W2", name: "W2", polygons: [square(10, 10, 0.1)] }] : []),
};

describe("inMultiPolygon", () => {
  it("is true inside, false outside, and false inside a hole", () => {
    const ring = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
    const hole = [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]];
    expect(inMultiPolygon(2, 2, [[ring, hole]])).toBe(true);
    expect(inMultiPolygon(5, 5, [[ring, hole]])).toBe(false);
    expect(inMultiPolygon(11, 5, [[ring, hole]])).toBe(false);
  });

  it("works across several polygons", () => {
    expect(inMultiPolygon(21, 1, [square(0, 0, 2), square(20, 0, 2)])).toBe(true);
    expect(inMultiPolygon(10, 1, [square(0, 0, 2), square(20, 0, 2)])).toBe(false);
  });
});

describe("locate", () => {
  it("returns the ward a point is in", () => {
    expect(locate(9.95, 9.95, DATA)).toEqual({ level: "ward", city: "alpha", ward: { id: "W1", name: "W/1" } });
    expect(locate(10.05, 10.05, DATA)).toEqual({ level: "ward", city: "alpha", ward: { id: "W2", name: "W2" } });
  });

  it("a point in the city but in no ward is city only, never a guessed ward", () => {
    expect(locate(10.05, 9.95, DATA)).toEqual({ level: "city", city: "alpha", ward: null });
  });

  it("a city with no wards is city only inside its radius", () => {
    expect(locate(40.05, 40.05, DATA)).toEqual({ level: "city", city: "beta", ward: null });
  });

  it("outside every city is none, with the nearest city and its distance", () => {
    const r = locate(20, 20, DATA);
    expect(r.level).toBe("none");
    if (r.level === "none") {
      expect(r.nearest.city).toBe("alpha");
      expect(r.nearest.distanceKm).toBe(Math.round(distanceKm(20, 20, 10, 10)));
    }
  });

  it("rounds the position to 3 decimals before using it, so a finer fix changes nothing", () => {
    expect(roundCoord(19.07649)).toBe(19.076);
    expect(roundCoord(19.0765)).toBe(19.077);
    // 9.9999 rounds to 10.0, which is the corner of W2's square
    expect(locate(9.9996, 9.9996, DATA)).toEqual(locate(10, 10, DATA));
  });

  it("distance: one degree of latitude is about 111.2 km", () => {
    expect(distanceKm(0, 0, 1, 0)).toBeGreaterThan(111.0);
    expect(distanceKm(0, 0, 1, 0)).toBeLessThan(111.4);
  });
});
