// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CPCB_METHOD, cpcbAqi, cpcbBand, cpcbConcentration, cpcbSubIndex } from "./cpcb";

// BUILD_PLAN section 8, CPCB NAQI PM2.5 24h fixtures. 45 -> 75 and 150 -> 323 are published examples.
const FIXTURES: Array<[number, number]> = [
  [30, 50],
  [45, 75],
  [60, 100],
  [75, 150],
  [90, 200],
  [120, 300],
  [250, 400],
  [150, 323],
];

describe("CPCB NAQI sub-index, PM2.5 24h", () => {
  it.each(FIXTURES)("PM2.5 %s -> %s", (c, i) => {
    expect(cpcbSubIndex("pm25", c)?.value).toBe(i);
  });

  it("non-breakpoint values follow the published formula and round to nearest: 31 -> 51.67 -> 52", () => {
    expect(cpcbSubIndex("pm25", 31)?.value).toBe(52);
    expect(cpcbSubIndex("pm25", 0)?.value).toBe(0);
  });

  it("is monotonic and continuous across the scale", () => {
    let prev = 0;
    for (let c = 0; c <= 250; c += 0.5) {
      const v = cpcbSubIndex("pm25", c)!.value;
      expect(v).toBeGreaterThanOrEqual(prev);
      expect(v - prev).toBeLessThanOrEqual(2);
      prev = v;
    }
  });

  it("above the last published limit (Severe) returns 400 with a flag instead of inventing a formula", () => {
    const r = cpcbSubIndex("pm25", 300)!;
    expect(r.band).toBe("Severe");
    expect(r.value).toBe(400);
    expect(r.flags).toContain("severe-band-formula-unverified");
  });

  it("rejects negative and non-finite input", () => {
    expect(cpcbSubIndex("pm25", -1)).toBeNull();
    expect(cpcbSubIndex("pm25", Number.NaN)).toBeNull();
  });
});

describe("CPCB other pollutants", () => {
  it("PM10 limits", () => {
    expect(cpcbSubIndex("pm10", 100)?.value).toBe(100);
    expect(cpcbSubIndex("pm10", 250)?.value).toBe(200);
    expect(cpcbSubIndex("pm10", 430)?.value).toBe(400);
  });
  it("CO mg/m3 8h and O3 8h limits", () => {
    expect(cpcbSubIndex("co", 2.0)?.value).toBe(100);
    expect(cpcbSubIndex("co", 10)?.value).toBe(200);
    expect(cpcbSubIndex("o3", 168)?.value).toBe(200);
    expect(cpcbSubIndex("o3", 748)?.value).toBe(400);
  });
  it("NO2 and SO2 24h limits", () => {
    expect(cpcbSubIndex("no2", 80)?.value).toBe(100);
    expect(cpcbSubIndex("so2", 380)?.value).toBe(200);
  });
});

describe("cpcbBand", () => {
  it("maps AQI to the six CPCB categories", () => {
    expect(cpcbBand(50)).toBe("Good");
    expect(cpcbBand(51)).toBe("Satisfactory");
    expect(cpcbBand(101)).toBe("Moderately polluted");
    expect(cpcbBand(201)).toBe("Poor");
    expect(cpcbBand(301)).toBe("Very poor");
    expect(cpcbBand(401)).toBe("Severe");
  });
});

describe("cpcbAqi (overall)", () => {
  const hours = (v: number, n = 24): Array<number | null> => Array.from({ length: n }, () => v);
  const nulls = (n: number): Array<number | null> => Array.from({ length: n }, () => null);

  it("overall is the worst sub-index and needs 3 pollutants including PM2.5 or PM10", () => {
    const r = cpcbAqi({ pm25: hours(45), no2: hours(30), so2: hours(20) });
    expect(r.value).toBe(75);
    expect(r.pollutant).toBe("pm25");
    expect(r.method).toBe(CPCB_METHOD);
    expect(r.method).toBe("cpcb-naqi/2014");
  });

  it("no overall AQI with only two pollutants, but sub-indices are still returned", () => {
    const r = cpcbAqi({ pm25: hours(45), no2: hours(30) });
    expect(r.value).toBeUndefined();
    expect(r.subIndices.pm25).toBe(75);
    expect(r.flags).toContain("fewer-than-3-pollutants");
  });

  it("no overall AQI when three pollutants are present but neither PM2.5 nor PM10", () => {
    const r = cpcbAqi({ no2: hours(30), so2: hours(20), o3: hours(60, 8) });
    expect(r.value).toBeUndefined();
    expect(r.flags).toContain("no-particulate-matter");
  });

  it("a sub-index needs at least 16 valid hours of the 24", () => {
    const fifteen = [...hours(45, 15), ...nulls(9)];
    const sixteen = [...hours(45, 16), ...nulls(8)];
    expect(cpcbAqi({ pm25: fifteen, no2: hours(30), so2: hours(20) }).subIndices.pm25).toBeUndefined();
    expect(cpcbAqi({ pm25: sixteen, no2: hours(30), so2: hours(20) }).subIndices.pm25).toBe(75);
  });

  it("flags PM readings above 999 ug/m3 as analyser range exceeded and excludes them rather than capping", () => {
    const series = [...hours(45, 20), 1500, 1500, 1500, 1500];
    const r = cpcbAqi({ pm25: series, no2: hours(30), so2: hours(20) });
    expect(r.flags).toContain("analyser-range-exceeded");
    expect(r.subIndices.pm25).toBe(75);
  });

  it("has no sub-index if exclusion leaves fewer than 16 valid hours", () => {
    const series = [...hours(45, 10), ...hours(1500, 14)];
    const r = cpcbAqi({ pm25: series, no2: hours(30), so2: hours(20) });
    expect(r.flags).toContain("analyser-range-exceeded");
    expect(r.subIndices.pm25).toBeUndefined();
  });

  it("8 hour pollutants need 6 of 8 hours (75 percent), an assumption logged in BUILD_STATUS", () => {
    expect(cpcbAqi({ pm25: hours(45), o3: [...hours(100, 5), ...nulls(3)], no2: hours(30) }).subIndices.o3).toBeUndefined();
    expect(cpcbAqi({ pm25: hours(45), o3: [...hours(100, 6), ...nulls(2)], no2: hours(30) }).subIndices.o3).toBe(
      cpcbSubIndex("o3", 100)?.value
    );
  });

  it("does not mutate its input", () => {
    const input = Object.freeze({ pm25: Object.freeze(hours(45)), no2: Object.freeze(hours(30)), so2: Object.freeze(hours(20)) });
    expect(() => cpcbAqi(input)).not.toThrow();
  });
});

describe("CPCB sub-index back to concentration", () => {
  it("is the reverse of cpcbSubIndex and gives nothing above the table", () => {
    expect(cpcbConcentration("pm25", 323)).toBeCloseTo(149.9, 1);
    expect(cpcbConcentration("co", 50)).toBe(1);
    expect(cpcbConcentration("pm10", 401)).toBeNull();
  });
});
