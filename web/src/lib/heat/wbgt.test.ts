// @vitest-environment node
import { describe, expect, it } from "vitest";
import { bandWbgt, estimateWbgt, type WbgtBandScheme } from "./wbgt";

// A made-up scheme used only to test the band lookup mechanics; it is never shipped.
const TEST_SCHEME: WbgtBandScheme = {
  source: "test-only",
  checkedOn: "n/a",
  bands: [
    { id: "a", upToC: 10 },
    { id: "b", upToC: 20 },
    { id: "c", upToC: Infinity },
  ],
};

describe("bandWbgt", () => {
  it("is 'unclassified' with no official scheme", () => {
    expect(bandWbgt(30, null)).toBe("unclassified");
  });
  it("uses the first band whose upper edge is above the value (edges go up)", () => {
    expect(bandWbgt(9.9, TEST_SCHEME)).toBe("a");
    expect(bandWbgt(10, TEST_SCHEME)).toBe("b");
    expect(bandWbgt(99, TEST_SCHEME)).toBe("c");
  });
});

describe("estimateWbgt", () => {
  const noon = {
    at: new Date("2026-06-21T05:00:00Z"),
    latDeg: 19.07,
    lonDeg: 72.88,
    tempC: 33,
    rhPct: 65,
    pressureHPa: 1008,
    wind10Ms: 3,
    ghiWm2: 900,
    directHorizontalWm2: 600,
  };
  it("returns an estimated value with method id and sun above shade at midday", () => {
    const r = estimateWbgt(noon);
    expect(r).toBeDefined();
    expect(r?.kind).toBe("estimated");
    expect(r?.method).toBe("liljegren/1");
    expect(r?.band).toBe("unclassified");
    expect(r!.sunC).toBeGreaterThan(r!.shadeC);
    expect(r!.sunC).toBeGreaterThan(20);
    expect(r!.sunC).toBeLessThan(40);
  });
  it("rounds to 0.1 C", () => {
    const r = estimateWbgt(noon)!;
    expect(Math.round(r.sunC * 10) / 10).toBe(r.sunC);
  });
  it("returns undefined, not a number, when an input is missing", () => {
    expect(estimateWbgt({ ...noon, rhPct: Number.NaN })).toBeUndefined();
  });
});
