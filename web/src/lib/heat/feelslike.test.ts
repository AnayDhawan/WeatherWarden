// @vitest-environment node
import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/thermofeel-reference.json";
import { feelsLike, heatIndexC, windChillC, windChillRawC } from "./feelslike";

function rhPct(tK: number, tdK: number): number {
  const t = tK - 273.15;
  const td = tdK - 273.15;
  return ((6.11 * 10 ** ((7.5 * td) / (237.3 + td))) / (6.11 * 10 ** ((7.5 * t) / (237.3 + t)))) * 100;
}

describe("heat index (NWS) vs reference expected values", () => {
  it("matches the 50 reference cases within 0.001 K", () => {
    for (const c of fixture.cases) {
      const hi = heatIndexC(c.t2mK - 273.15, rhPct(c.t2mK, c.tdK)) + 273.15;
      expect(Math.abs(hi - c.heatIndexAdjK)).toBeLessThan(0.001);
    }
  });

  it("is monotonic in humidity at 35 C (more humid feels hotter) over 40-90 %", () => {
    let prev = -Infinity;
    for (let rh = 40; rh <= 90; rh += 5) {
      const v = heatIndexC(35, rh);
      expect(v).toBeGreaterThan(prev);
      prev = v;
    }
  });

  it("returns air temperature at or below 40 F", () => {
    expect(heatIndexC(2, 80)).toBe(2);
  });
});

describe("wind chill formula vs reference expected values", () => {
  it("matches the 50 reference cases within 0.001 K (raw formula)", () => {
    for (const c of fixture.cases) {
      const wc = windChillRawC(c.t2mK - 273.15, c.va10 * 3.6) + 273.15;
      expect(Math.abs(wc - c.windChillK)).toBeLessThan(0.001);
    }
  });

  it("-10 C at 30 km/h evaluates the published formula to about -19.5 C (hand arithmetic, not a chart lookup)", () => {
    // 13.12 + 0.6215*(-10) - 11.37*30^0.16 + 0.3965*(-10)*30^0.16
    expect(windChillRawC(-10, 30)).toBeCloseTo(-19.5, 1);
  });

  it("is only applied inside its validity limits", () => {
    expect(windChillC(15, 30)).toBe(15);
    expect(windChillC(5, 2)).toBe(5);
    expect(windChillC(5, 20)).toBeLessThan(5);
  });
});

describe("feelsLike", () => {
  it("picks the standard that applies", () => {
    expect(feelsLike(33, 70, 10).kind).toBe("heat-index");
    expect(feelsLike(-2, 80, 25).kind).toBe("wind-chill");
    expect(feelsLike(18, 50, 10)).toEqual({ feelsC: 18, kind: "air-temp" });
  });
  it("skips heat index when humidity is unknown", () => {
    expect(feelsLike(33, undefined, 10).kind).toBe("air-temp");
  });
});
