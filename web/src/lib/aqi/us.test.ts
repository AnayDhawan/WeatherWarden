// @vitest-environment node
import { describe, expect, it } from "vitest";
import { US_METHOD, usAqi, usBand, usSubIndex } from "./us";
import { REFERENCES, ppbToUgm3 } from "./units";

// BUILD_PLAN section 8, US AQI PM2.5 (2024 table) fixtures.
const PM25_FIXTURES: Array<[number, number]> = [
  [0, 0],
  [4.5, 25],
  [9.0, 50],
  [9.1, 51],
  [12.0, 56],
  [20.0, 71],
  [35.4, 100],
  [35.5, 101],
  [55.4, 150],
  [55.5, 151],
  [125.4, 200],
  [125.5, 201],
  [225.4, 300],
  [225.5, 301],
];

describe("US AQI PM2.5 (2024 breakpoints)", () => {
  it.each(PM25_FIXTURES)("PM2.5 %s ug/m3 -> AQI %s", (c, aqi) => {
    expect(usSubIndex("pm25", c)?.value).toBe(aqi);
  });

  it("truncates (not rounds) the concentration to 0.1 before interpolating (TAD step 1)", () => {
    // 35.49 truncates to 35.4 -> 100; rounding would give 35.5 -> 101
    expect(usSubIndex("pm25", 35.49)?.value).toBe(100);
    expect(usSubIndex("pm25", 9.09)?.value).toBe(50); // 9.0 -> 50
    expect(usSubIndex("pm25", 35.99)?.value).toBe(usSubIndex("pm25", 35.9)?.value);
  });

  it("reproduces the EPA worked example PM2.5 35.9 -> 102", () => {
    expect(usSubIndex("pm25", 35.9)?.value).toBe(102);
  });

  it("extends the Hazardous segment above 500 with Equation 1 (TAD Table 6 footnote 4)", () => {
    expect(usSubIndex("pm25", 325.4)?.value).toBe(500);
    const above = usSubIndex("pm25", 425.4);
    expect(above?.aboveScale).toBe(true);
    // 301 + (500-301)/(325.4-225.5) * (425.4-225.5) = 699
    expect(above?.value).toBe(699);
  });

  it("is monotonic non-decreasing across 0..400 ug/m3 in 0.1 steps", () => {
    let prev = -1;
    for (let i = 0; i <= 4000; i++) {
      const v = usSubIndex("pm25", i / 10)!.value;
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });

  it("jumps by at most 2 AQI points between adjacent 0.1 steps (the documented step at breakpoints)", () => {
    let maxJump = 0;
    for (let i = 1; i <= 3000; i++) {
      const d = usSubIndex("pm25", i / 10)!.value - usSubIndex("pm25", (i - 1) / 10)!.value;
      maxJump = Math.max(maxJump, d);
    }
    expect(maxJump).toBeLessThanOrEqual(2);
  });

  it("rejects negative and non-finite input", () => {
    expect(usSubIndex("pm25", -0.1)).toBeNull();
    expect(usSubIndex("pm25", Number.NaN)).toBeNull();
    expect(usSubIndex("pm25", Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe("US AQI other pollutants (TAD Table 6 and worked examples)", () => {
  it("PM10 integer truncation and segments", () => {
    expect(usSubIndex("pm10", 54)?.value).toBe(50);
    expect(usSubIndex("pm10", 55)?.value).toBe(51);
    expect(usSubIndex("pm10", 154.9)?.value).toBe(100); // truncates to 154
    expect(usSubIndex("pm10", 604)?.value).toBe(500);
  });

  it("O3 8h worked example: 0.07853333 ppm -> 126", () => {
    expect(usSubIndex("o3_8h", 0.07853333)?.value).toBe(126);
  });

  it("O3 1h: 0.162 ppm -> 147 by Equation 1; below 0.125 has no 1h index", () => {
    // EPA's TAD prints "= 148" for this example, but (150-101)/(0.164-0.125)*(0.162-0.125)+101 = 147.49,
    // which rounds to 147. We follow the equation; the discrepancy is logged in docs/DATA_SOURCES.md.
    expect(usSubIndex("o3_1h", 0.162)?.value).toBe(147);
    expect(usSubIndex("o3_1h", 0.104)).toBeNull();
  });

  it("CO 8h worked example: 8.4 ppm -> 90", () => {
    expect(usSubIndex("co", 8.4)?.value).toBe(90);
  });

  it("SO2 1h and NO2 1h segment ends", () => {
    expect(usSubIndex("so2", 35)?.value).toBe(50);
    expect(usSubIndex("so2", 36)?.value).toBe(51);
    expect(usSubIndex("no2", 100)?.value).toBe(100);
    expect(usSubIndex("no2", 101)?.value).toBe(101);
    expect(usSubIndex("no2", 2049)?.value).toBe(500);
  });
});

describe("usBand", () => {
  it("names the six categories", () => {
    expect(usBand(0)).toBe("Good");
    expect(usBand(50)).toBe("Good");
    expect(usBand(51)).toBe("Moderate");
    expect(usBand(101)).toBe("Unhealthy for Sensitive Groups");
    expect(usBand(151)).toBe("Unhealthy");
    expect(usBand(201)).toBe("Very Unhealthy");
    expect(usBand(301)).toBe("Hazardous");
    expect(usBand(800)).toBe("Hazardous");
  });
});

describe("usAqi (multi-pollutant, ug/m3 inputs)", () => {
  it("returns null with no pollutants", () => {
    expect(usAqi({})).toBeNull();
  });

  it("is the max sub-index with its pollutant and the method id", () => {
    const r = usAqi({ pm25: 35.9, pm10: 40 })!;
    expect(r.method).toBe(US_METHOD);
    expect(r.method).toBe("us-aqi/2024-05");
    expect(r.pollutant).toBe("pm25");
    expect(r.value).toBe(102);
    expect(r.band).toBe("Unhealthy for Sensitive Groups");
    expect(r.subIndices.pm10).toBeLessThan(r.subIndices.pm25!);
  });

  it("converts gases from ug/m3 at EPA reference conditions (25 C, 101.325 kPa)", () => {
    // 0.078 ppm O3 = 78 ppb -> 126 (EPA worked example), through a ug/m3 round trip
    const ugm3 = ppbToUgm3("o3", 78, REFERENCES["us-epa"]);
    expect(ugm3).toBeCloseTo(153.0, 0);
    const r = usAqi({ o3: ugm3 })!;
    expect(r.pollutant).toBe("o3_8h");
    expect(r.value).toBe(126);
  });

  it("flags SO2 at or above 305 ppb because the 24 h average is needed, and fixes it at 200", () => {
    const ugm3 = ppbToUgm3("so2", 400, REFERENCES["us-epa"]);
    const r = usAqi({ so2: ugm3 })!;
    expect(r.flags).toContain("so2-needs-24h-average");
    expect(r.subIndices.so2).toBe(200);
  });

  it("flags 8h O3 above its scale when no 1h value is given", () => {
    const ugm3 = ppbToUgm3("o3", 250, REFERENCES["us-epa"]); // 0.250 ppm
    const r = usAqi({ o3: ugm3 })!;
    expect(r.flags).toContain("o3-8h-above-scale");
    expect(r.subIndices.o3_8h).toBe(300);
  });

  it("does not mutate its input", () => {
    const input = Object.freeze({ pm25: 20, pm10: 50 });
    expect(() => usAqi(input)).not.toThrow();
  });
});
