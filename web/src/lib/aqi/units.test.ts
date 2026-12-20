// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MOLAR_MASS, REFERENCES, molarVolume, ppbToUgm3, ugm3ToPpb } from "./units";

describe("units", () => {
  it("molar volume at the EPA reference (25 C, 101.325 kPa) is 24.4655 L/mol", () => {
    expect(molarVolume(REFERENCES["us-epa"])).toBeCloseTo(24.4655, 3);
  });

  it("EPA reference is marked verified (40 CFR 50 Appendix A-2: 25 C, 760 mm Hg)", () => {
    expect(REFERENCES["us-epa"].verified).toBe(true);
    expect(REFERENCES["us-epa"].tempC).toBe(25);
    expect(REFERENCES["us-epa"].pressureKpa).toBeCloseTo(101.325, 3);
  });

  it("NO2 secondary standard cross-check: 0.053 ppm is about 100 ug/m3 (40 CFR 50.11(c))", () => {
    expect(ppbToUgm3("no2", 53, REFERENCES["us-epa"])).toBeCloseTo(99.7, 0);
  });

  it("round-trips ppb <-> ug/m3 for every gas and reference", () => {
    for (const ref of Object.values(REFERENCES)) {
      for (const gas of ["o3", "no2", "so2", "co"] as const) {
        for (const ppb of [0.5, 10, 53, 1000]) {
          const back = ugm3ToPpb(gas, ppbToUgm3(gas, ppb, ref), ref);
          expect(Math.abs(back - ppb) / ppb).toBeLessThan(1e-9);
        }
      }
    }
  });

  it("a warmer reference gives a larger molar volume, so fewer ug/m3 per ppb", () => {
    expect(molarVolume(REFERENCES["us-epa"])).toBeGreaterThan(molarVolume(REFERENCES["eu-293k"]));
    expect(ppbToUgm3("o3", 50, REFERENCES["us-epa"])).toBeLessThan(ppbToUgm3("o3", 50, REFERENCES["eu-293k"]));
  });

  it("states which references are unverified so callers can flag them", () => {
    expect(REFERENCES["eu-293k"].verified).toBe(false);
    expect(REFERENCES["india-298k"].verified).toBe(false);
  });

  it("has a molar mass for each gas", () => {
    expect(Object.keys(MOLAR_MASS).sort()).toEqual(["co", "no2", "o3", "so2"]);
  });
});
