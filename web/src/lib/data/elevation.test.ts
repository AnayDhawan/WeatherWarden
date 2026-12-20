// @vitest-environment node
import { describe, expect, it } from "vitest";
import { adjustForElevation, LAPSE_K_PER_KM, ELEVATION_THRESHOLD_M } from "./elevation";

describe("adjustForElevation (P2-03)", () => {
  it("defaults: 6.5 K/km, applied only when |dz| > 50 m", () => {
    expect(LAPSE_K_PER_KM).toBe(6.5);
    expect(ELEVATION_THRESHOLD_M).toBe(50);
  });

  it("does nothing at or inside the 50 m threshold", () => {
    expect(adjustForElevation(20, 100, 150)).toMatchObject({ valueC: 20, adjusted: false });
    expect(adjustForElevation(20, 100, 151).adjusted).toBe(true);
  });

  it("a station BELOW the city reference reads warmer: adjust down to city height", () => {
    // station at 0 m, city at 1000 m: city is 6.5 K colder
    const r = adjustForElevation(30, 0, 1000);
    expect(r.valueC).toBeCloseTo(23.5, 6);
    expect(r.adjusted).toBe(true);
    expect(r.note).toContain("lapse");
    expect(r.note).toContain("1000");
  });

  it("a station ABOVE the city reference reads colder: adjust up", () => {
    const r = adjustForElevation(10, 1000, 0);
    expect(r.valueC).toBeCloseTo(16.5, 6);
  });

  it("is reversible (adjust there and back)", () => {
    const there = adjustForElevation(25, 300, 900).valueC;
    expect(adjustForElevation(there, 900, 300).valueC).toBeCloseTo(25, 9);
  });

  it("unknown station elevation: no adjustment, flagged", () => {
    const r = adjustForElevation(20, undefined, 900);
    expect(r).toMatchObject({ valueC: 20, adjusted: false });
    expect(r.note).toContain("unknown");
  });

  it("custom lapse rate is honoured", () => {
    expect(adjustForElevation(20, 0, 1000, { lapseKPerKm: 10 }).valueC).toBeCloseTo(10, 9);
  });
});
