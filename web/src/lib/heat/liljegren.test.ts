// @vitest-environment node
import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/thermofeel-reference.json";
import { liljegrenWbgt, windSpeed2m, esat, solveGlobe, solveNaturalWetBulb } from "./liljegren";

// Magnus-Tetens relative humidity, as in thermofeel calculate_relative_humidity_percent.
function rhPct(tK: number, tdK: number): number {
  const t = tK - 273.15;
  const td = tdK - 273.15;
  const es = 6.11 * 10 ** ((7.5 * t) / (237.3 + t));
  const e = 6.11 * 10 ** ((7.5 * td) / (237.3 + td));
  return (e / es) * 100;
}

describe("Liljegren WBGT vs reference expected values (thermofeel test suite)", () => {
  it("fixture file is the 50-case table with citation", () => {
    expect(fixture.cases).toHaveLength(50);
    expect(fixture._about).toContain("thermofeel");
  });

  it("matches the reference sun WBGT for every case within 0.001 K", () => {
    let maxDiff = 0;
    for (const c of fixture.cases) {
      const r = liljegrenWbgt({
        tempC: c.t2mK - 273.15,
        rhPct: rhPct(c.t2mK, c.tdK),
        pressureHPa: 1013.25,
        wind10Ms: c.va10,
        ssrdWm2: c.ssrdJ / 3600,
        fdir: c.fdirJ / c.ssrdJ,
        cossza: c.cossza,
      });
      expect(r.sunC).not.toBeNull();
      const diff = Math.abs((r.sunC as number) + 273.15 - c.wbgtLiljegrenK);
      maxDiff = Math.max(maxDiff, diff);
    }
    expect(maxDiff).toBeLessThan(0.001);
  });
});

describe("Liljegren physical sanity", () => {
  const base = { tempC: 32, rhPct: 60, pressureHPa: 1010, wind10Ms: 2, ssrdWm2: 800, fdir: 0.6, cossza: 0.8 };

  it("sun WBGT exceeds shade WBGT in strong sun, and they are close at night", () => {
    const day = liljegrenWbgt(base);
    expect(day.sunC as number).toBeGreaterThan(day.shadeC as number);
    const night = liljegrenWbgt({ ...base, ssrdWm2: 0, fdir: 0, cossza: -0.5 });
    expect(Math.abs((night.sunC as number) - (night.shadeC as number))).toBeLessThan(1.0);
  });

  it("WBGT never exceeds air temperature by a large margin at high humidity, and rises with humidity", () => {
    const dry = liljegrenWbgt({ ...base, rhPct: 20 }).shadeC as number;
    const humid = liljegrenWbgt({ ...base, rhPct: 90 }).shadeC as number;
    expect(humid).toBeGreaterThan(dry);
    expect(humid).toBeLessThan(base.tempC + 1);
  });

  it("natural wet bulb is at or below air temperature and at or above the dew point at 100 % RH in shade", () => {
    const tnw = solveNaturalWetBulb(305.15, 1.0, 1013.25, 1, 0, 0, 1);
    expect(tnw).toBeCloseTo(32, 0);
  });

  it("globe temperature rises with solar radiation", () => {
    const lo = solveGlobe(305.15, 0.5, 1013.25, 1, 100, 0.5, 0.7);
    const hi = solveGlobe(305.15, 0.5, 1013.25, 1, 900, 0.5, 0.7);
    expect(hi).toBeGreaterThan(lo);
  });

  it("returns null for non-converging or invalid input rather than a number", () => {
    const r = liljegrenWbgt({ ...base, tempC: Number.NaN });
    expect(r.sunC).toBeNull();
    expect(r.shadeC).toBeNull();
  });

  it("esat at 20 C is about 23.4 hPa (Buck 1981 form)", () => {
    expect(esat(293.15)).toBeCloseTo(23.4, 0);
  });

  it("2 m wind is below the 10 m wind and floored at 0.13 m/s", () => {
    expect(windSpeed2m(3, 0.8, 800)).toBeLessThan(3);
    expect(windSpeed2m(0.0, 0.8, 800)).toBeCloseTo(0.13, 5);
  });
});
