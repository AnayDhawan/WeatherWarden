// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Observation } from "../types";
import { distanceKm, fuseNowTemperature, type NowTempContext } from "./temp-now";

const NOW = new Date("2026-07-01T12:00:00Z");
// city centre at (1.35, 103.82), elevation 15 m (Singapore-like numbers used only as test geometry)
const CITY = { lat: 1.35, lon: 103.82, elevM: 15, radiusKm: 15 };
const ctx: NowTempContext = { now: NOW, city: CITY };

function o(over: Partial<Observation> & { min?: number; dLat?: number }): Observation {
  const { min = 5, dLat = 0, ...rest } = over;
  return {
    variable: "temp_c",
    value: 30,
    validAt: new Date(NOW.getTime() - min * 60000).toISOString(),
    windowMin: 0,
    source: "nea",
    stationId: "S1",
    lat: CITY.lat + dLat,
    lon: CITY.lon,
    elevM: 15,
    flags: [],
    ...rest,
  };
}

describe("distanceKm", () => {
  it("one degree of latitude is about 111.2 km", () => {
    expect(distanceKm(0, 0, 1, 0)).toBeGreaterThan(111.0);
    expect(distanceKm(0, 0, 1, 0)).toBeLessThan(111.4);
    expect(distanceKm(10, 20, 10, 20)).toBe(0);
  });
});

describe("fuseNowTemperature: observation first", () => {
  it("median of two or more independent stations, n counted, spread reported", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 30, dLat: 0.02 }), o({ stationId: "B", value: 31, dLat: 0.03 }), o({ stationId: "C", value: 32.5, dLat: 0.04 })], ctx);
    expect(r.tempC).toBe(31);
    expect(r.n).toBe(3);
    expect(r.spreadC).toBe(2.5);
    expect(r.method).toBe("obs-median/1");
    expect(r.kind).toBe("observed");
    expect(r.flags).not.toContain("single-station");
  });

  it("two stations: median is their mean", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 30, dLat: 0.02 }), o({ stationId: "B", value: 31, dLat: 0.03 })], ctx);
    expect(r.tempC).toBe(30.5);
    expect(r.n).toBe(2);
  });

  it("one station: says so", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 30.04, dLat: 0.02 })], ctx);
    expect(r.tempC).toBe(30);
    expect(r.n).toBe(1);
    expect(r.method).toBe("obs-single/1");
    expect(r.flags).toContain("single-station");
    expect(r.spreadC).toBe(0);
  });

  it("one wild station does not move the median of five", () => {
    const vals = [30, 30.2, 30.4, 30.6, 33.9];
    const r = fuseNowTemperature(vals.map((v, i) => o({ stationId: `S${i}`, value: v, dLat: 0.01 * (i + 1) })), ctx);
    expect(r.tempC).toBe(30.4);
  });

  it("ignores stations outside the radius", () => {
    const r = fuseNowTemperature([o({ stationId: "near", value: 30, dLat: 0.05 }), o({ stationId: "far", value: 10, dLat: 1.0 })], ctx);
    expect(r.n).toBe(1);
    expect(r.tempC).toBe(30);
  });

  it("ignores records that failed QC, but they stay countable by the caller", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 30, dLat: 0.02 }), o({ stationId: "B", value: 99, dLat: 0.03, flags: ["qc:range"] })], ctx);
    expect(r.n).toBe(1);
    expect(r.tempC).toBe(30);
    expect(r.excluded).toEqual([{ source: "nea", stationId: "B", reason: "qc:range" }]);
  });

  it("uses only the newest record of each station", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 25, min: 30, dLat: 0.02 }), o({ stationId: "A", value: 30, min: 2, dLat: 0.02 })], ctx);
    expect(r.tempC).toBe(30);
    expect(r.n).toBe(1);
    expect(r.ageMin).toBe(2);
  });

  it("ageMin is the age of the newest contributing observation", () => {
    const r = fuseNowTemperature([o({ stationId: "A", min: 12, dLat: 0.02 }), o({ stationId: "B", min: 4, dLat: 0.03 })], ctx);
    expect(r.ageMin).toBe(4);
  });

  it("two sources reporting the same physical station (under 0.3 km apart) count once", () => {
    const r = fuseNowTemperature([o({ source: "nws", stationId: "KNYC", value: 30, dLat: 0.02 }), o({ source: "metar", stationId: "KNYC", value: 30.2, dLat: 0.0005 })], ctx);
    expect(r.n).toBe(2);
    const r2 = fuseNowTemperature([o({ source: "nws", stationId: "A", value: 30, dLat: 0.02 }), o({ source: "metar", stationId: "B", value: 30.2, dLat: 0.0205 })], ctx);
    expect(r2.n).toBe(1);
    expect(r2.flags).toContain("colocated-collapsed");
  });

  it("adjusts to city elevation and records the adjustment", () => {
    const hill = o({ stationId: "H", value: 20, elevM: 1015, dLat: 0.02 }); // 1000 m above the city
    const r = fuseNowTemperature([hill], ctx);
    expect(r.tempC).toBe(26.5);
    expect(r.flags).toContain("elevation-adjusted");
    expect(r.notes.some((n) => n.includes("lapse"))).toBe(true);
  });

  it("flags disagreement when the spread is above the threshold", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 25, dLat: 0.02 }), o({ stationId: "B", value: 31, dLat: 0.03 })], ctx);
    expect(r.flags).toContain("sources-disagree");
  });

  it("ignores non-temperature observations", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 30, dLat: 0.02 }), o({ stationId: "P", variable: "pm25_ugm3", value: 500, dLat: 0.02 })], ctx);
    expect(r.n).toBe(1);
  });
});

describe("fuseNowTemperature: model fill", () => {
  const model = { source: "open-meteo:best_match", value: 28.34, validAt: new Date(NOW.getTime() - 20 * 60000).toISOString() };

  it("fills in from the model when no station passes, labelled modelled", () => {
    const r = fuseNowTemperature([], { ...ctx, model });
    expect(r.tempC).toBe(28.3);
    expect(r.kind).toBe("modelled");
    expect(r.method).toBe("model-fill/open-meteo:best_match");
    expect(r.flags).toContain("modelled");
    expect(r.n).toBe(1);
    expect(r.ageMin).toBe(20);
  });

  it("observations beat the model even when they disagree", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 33, dLat: 0.02 })], { ...ctx, model });
    expect(r.tempC).toBe(33);
    expect(r.kind).toBe("observed");
  });

  it("no stations and no model: no number, never a made-up one", () => {
    const r = fuseNowTemperature([], ctx);
    expect(r.tempC).toBeUndefined();
    expect(r.kind).toBe("none");
    expect(r.n).toBe(0);
    expect(r.flags).toContain("no-data");
  });

  it("all stations rejected falls through to the model", () => {
    const r = fuseNowTemperature([o({ stationId: "A", value: 99, flags: ["qc:range"], dLat: 0.02 })], { ...ctx, model });
    expect(r.kind).toBe("modelled");
  });
});

describe("fuseNowTemperature: purity", () => {
  it("does not mutate its input", () => {
    const input = [o({ stationId: "A", dLat: 0.02 })];
    const copy = JSON.stringify(input);
    fuseNowTemperature(input, ctx);
    expect(JSON.stringify(input)).toBe(copy);
  });
});
