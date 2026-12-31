import { describe, expect, it } from "vitest";
import type { Observation } from "../types";
import { estimateSpatialTemperature } from "./temp-spatial";
import { estimateAreaTemperature } from "./temp-field";
const validAt = "2026-01-01T10:00:00Z";
const opts = { validAt, now: new Date(validAt), radiusKm: 50, maxAgeMin: 60 };
const ob = (stationId: string, lat: number, lon: number, value: number): Observation =>
  ({ stationId, source: "test", lat, lon, value, validAt, variable: "temp_c", windowMin: 0, flags: [] });
const obs = [ob("a", -.1, -.1, 25), ob("b", -.1, .1, 30), ob("c", .1, 0, 35)];
const samples = [{ lat: 0, lon: 0, areaWeight: 3 }, { lat: -.02, lon: 0, areaWeight: 1 }];
describe("temperature field area quadrature", () => {
  it("uses the same station field at every point and preserves original linear weights", () => {
    const r = estimateAreaTemperature(samples, obs, opts);
    const p = samples.map(s => estimateSpatialTemperature(s, obs, opts).tempC!);
    expect(r.status).toBe("estimated");
    expect(r.tempC).toBeCloseTo((3 * p[0] + p[1]) / 4, 12);
    expect(r.used).toHaveLength(3);
    expect(r.used.reduce((n, u) => n + u.weight, 0)).toBeCloseTo(1, 12);
    expect(r.used.reduce((n, u) => n + u.weight * obs.find(o => o.stationId === u.stationId)!.value, 0)).toBeCloseTo(r.tempC!, 12);
    expect(r.interval).toBeNull();
    expect(r.supportedFraction).toBe(1);
  });
  it("rejects partial spatial support rather than relabelling a smaller area", () => {
    const r = estimateAreaTemperature([samples[0], { lat: .2, lon: 0, areaWeight: 1 }], obs, opts);
    expect(r).toMatchObject({ status: "insufficient-support", tempC: null, supportedFraction: .75, used: [], interval: null });
  });
  it("does not accept duplicate locations or invalid weights", () => {
    expect(() => estimateAreaTemperature([samples[0], samples[0]], obs, opts)).toThrow();
    expect(() => estimateAreaTemperature([{ ...samples[0], areaWeight: 0 }], obs, opts)).toThrow();
    expect(() => estimateAreaTemperature([], obs, opts)).toThrow();
  });
  it("withholds the area on stale measurements", () => {
    expect(estimateAreaTemperature(samples, obs, { ...opts, now: new Date("2026-01-01T11:01:00Z") }).tempC).toBeNull();
  });
});
