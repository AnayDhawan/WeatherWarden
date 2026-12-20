// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Observation } from "../types";
import { crossFieldCheck, qcPassRateBySource, qcPassed, qcTemperature, QC_REJECT_FLAGS } from "./temp";

const NOW = new Date("2026-07-01T12:00:00Z");
function obs(over: Partial<Observation> & { min?: number }): Observation {
  const { min = 0, ...rest } = over;
  return {
    variable: "temp_c",
    value: 25,
    validAt: new Date(NOW.getTime() - min * 60000).toISOString(),
    windowMin: 0,
    source: "src-a",
    stationId: "S1",
    lat: 1,
    lon: 1,
    flags: [],
    ...rest,
  };
}
function deepFreeze<T>(o: T): T {
  if (o && typeof o === "object") {
    Object.freeze(o);
    for (const v of Object.values(o as object)) deepFreeze(v);
  }
  return o;
}
const flagsOf = (r: Observation[], i: number) => r[i].flags;

describe("qcTemperature: purity", () => {
  it("never mutates its input (deep-frozen input does not throw) and returns new objects", () => {
    const input = deepFreeze([obs({ value: 99 }), obs({ stationId: "S2", value: 20 })]);
    const out = qcTemperature(input, { now: NOW }).observations;
    expect(out).toHaveLength(2);
    expect(out[0]).not.toBe(input[0]);
    expect(input[0].flags).toEqual([]);
    expect(out[0].flags).toContain("qc:range");
  });

  it("keeps every record (flags, never drops silently) and keeps order", () => {
    const input = [obs({ value: 99 }), obs({ stationId: "S2" }), obs({ stationId: "S3", value: -99 })];
    const out = qcTemperature(input, { now: NOW }).observations;
    expect(out.map((o) => o.stationId)).toEqual(["S1", "S2", "S3"]);
  });

  it("passes non-temperature observations through untouched", () => {
    const pm = obs({ variable: "pm25_ugm3", value: 9999 });
    const out = qcTemperature([pm], { now: NOW }).observations;
    expect(out[0].flags).toEqual([]);
    expect(out[0].value).toBe(9999);
  });
});

describe("qc range", () => {
  it("flags below -90 and above 60 C, passes the edges", () => {
    const r = qcTemperature(
      [obs({ value: -90.1 }), obs({ stationId: "b", value: 60.1 }), obs({ stationId: "c", value: -90 }), obs({ stationId: "d", value: 60 })],
      { now: NOW },
    ).observations;
    expect(flagsOf(r, 0)).toContain("qc:range");
    expect(flagsOf(r, 1)).toContain("qc:range");
    expect(flagsOf(r, 2)).not.toContain("qc:range");
    expect(flagsOf(r, 3)).not.toContain("qc:range");
  });

  it("flags NaN as range failure", () => {
    expect(qcTemperature([obs({ value: Number.NaN })], { now: NOW }).observations[0].flags).toContain("qc:range");
  });

  it("applies a per-month plausible band hook (climate range), month in UTC of the observation", () => {
    const monthly = (month: number) => (month === 7 ? { minC: 15, maxC: 45 } : undefined);
    const r = qcTemperature([obs({ value: 5 }), obs({ stationId: "b", value: 30 })], { now: NOW, monthlyBand: monthly }).observations;
    expect(flagsOf(r, 0)).toContain("qc:climate-range");
    expect(flagsOf(r, 1)).not.toContain("qc:climate-range");
  });
});

describe("qc unit check", () => {
  it("converts values that look like kelvin and flags them", () => {
    const r = qcTemperature([obs({ value: 298.15 })], { now: NOW }).observations[0];
    expect(r.value).toBeCloseTo(25, 6);
    expect(r.flags).toContain("qc:unit-converted-K");
    expect(r.flags).not.toContain("qc:range");
  });
  it("converts a source declared as Fahrenheit", () => {
    const r = qcTemperature([obs({ value: 77, source: "us-src" })], { now: NOW, declaredUnit: { "us-src": "F" } }).observations[0];
    expect(r.value).toBeCloseTo(25, 6);
    expect(r.flags).toContain("qc:unit-converted-F");
  });
  it("does not convert plain Celsius", () => {
    expect(qcTemperature([obs({ value: 40 })], { now: NOW }).observations[0].flags).toEqual([]);
  });
});

describe("qc freshness", () => {
  it("flags observations older than 60 minutes, not exactly 60", () => {
    const r = qcTemperature([obs({ min: 61 }), obs({ stationId: "b", min: 60 })], { now: NOW }).observations;
    expect(flagsOf(r, 0)).toContain("qc:stale");
    expect(flagsOf(r, 1)).not.toContain("qc:stale");
  });
  it("staleAfterMin is configurable per run", () => {
    const r = qcTemperature([obs({ min: 100 })], { now: NOW, staleAfterMin: 180 }).observations;
    expect(r[0].flags).not.toContain("qc:stale");
  });
  it("flags timestamps from the future (more than 5 min ahead of now)", () => {
    const r = qcTemperature([obs({ min: -10 })], { now: NOW }).observations;
    expect(r[0].flags).toContain("qc:future");
  });
});

describe("qc dedupe", () => {
  it("flags the second identical (source, station, time, variable) record", () => {
    const r = qcTemperature([obs({ value: 25 }), obs({ value: 25.4 })], { now: NOW }).observations;
    expect(flagsOf(r, 0)).not.toContain("qc:duplicate");
    expect(flagsOf(r, 1)).toContain("qc:duplicate");
  });
  it("different stations at the same time are not duplicates", () => {
    const r = qcTemperature([obs({}), obs({ stationId: "S2" })], { now: NOW }).observations;
    expect(flagsOf(r, 1)).not.toContain("qc:duplicate");
  });
});

describe("qc step", () => {
  it("flags a jump of more than 5 C within 10 minutes as suspect, on the later record", () => {
    const r = qcTemperature([obs({ min: 10, value: 20 }), obs({ min: 0, value: 25.1 })], { now: NOW }).observations;
    expect(flagsOf(r, 0)).not.toContain("qc:step");
    expect(flagsOf(r, 1)).toContain("qc:step");
  });
  it("exactly 5 C is not a step; a long gap is not checked", () => {
    expect(qcTemperature([obs({ min: 10, value: 20 }), obs({ min: 0, value: 25 })], { now: NOW }).observations[1].flags).not.toContain("qc:step");
    expect(qcTemperature([obs({ min: 40, value: 20 }), obs({ min: 0, value: 30 })], { now: NOW }).observations[1].flags).not.toContain("qc:step");
  });
  it("step is a suspect flag only, it does not reject", () => {
    const r = qcTemperature([obs({ min: 10, value: 20 }), obs({ min: 0, value: 26 })], { now: NOW }).observations;
    expect(qcPassed(r[1])).toBe(true);
  });
  it("is evaluated per station", () => {
    const r = qcTemperature([obs({ min: 10, value: 20 }), obs({ min: 0, value: 30, stationId: "S2" })], { now: NOW }).observations;
    expect(flagsOf(r, 1)).not.toContain("qc:step");
  });
});

describe("qc flatline", () => {
  const series = (n: number, stepMin: number, v = 22.3) =>
    Array.from({ length: n }, (_, i) => obs({ min: (n - 1 - i) * stepMin, value: v }));
  it("flags identical values spanning 3 h or more (at least 3 points)", () => {
    const r = qcTemperature(series(4, 60), { now: NOW, staleAfterMin: 1000 }).observations;
    expect(r.every((o) => o.flags.includes("qc:flatline"))).toBe(true);
  });
  it("does not flag 2 h of identical values", () => {
    const r = qcTemperature(series(3, 60), { now: NOW, staleAfterMin: 1000 }).observations;
    expect(r.some((o) => o.flags.includes("qc:flatline"))).toBe(false);
  });
  it("does not flag when the value moves by 0.1", () => {
    const s = series(4, 60);
    s[2] = { ...s[2], value: 22.4 };
    expect(qcTemperature(s, { now: NOW, staleAfterMin: 1000 }).observations.some((o) => o.flags.includes("qc:flatline"))).toBe(false);
  });
});

describe("qc spatial consistency", () => {
  const ring = (vals: number[]) => vals.map((v, i) => obs({ stationId: `N${i}`, value: v }));
  it("flags a station more than 4 C from the median of at least 3 neighbours", () => {
    const r = qcTemperature([obs({ stationId: "X", value: 30.5 }), ...ring([25, 25.5, 24.5])], { now: NOW }).observations;
    expect(flagsOf(r, 0)).toContain("qc:spatial");
    expect(r.slice(1).some((o) => o.flags.includes("qc:spatial"))).toBe(false);
  });
  it("exactly 4 C is allowed", () => {
    const r = qcTemperature([obs({ stationId: "X", value: 29 }), ...ring([25, 25, 25])], { now: NOW }).observations;
    expect(flagsOf(r, 0)).not.toContain("qc:spatial");
  });
  it("needs 3 neighbours: with 2 there is no spatial verdict", () => {
    const r = qcTemperature([obs({ stationId: "X", value: 40 }), ...ring([25, 25])], { now: NOW }).observations;
    expect(flagsOf(r, 0)).not.toContain("qc:spatial");
  });
  it("neighbours that failed range are not used as neighbours", () => {
    const r = qcTemperature([obs({ stationId: "X", value: 40 }), ...ring([25, 25]), obs({ stationId: "bad", value: 99 })], { now: NOW }).observations;
    expect(flagsOf(r, 0)).not.toContain("qc:spatial");
  });
  it("compares elevation-adjusted values when city elevation and station elevation are given", () => {
    // a station 1000 m higher is legitimately 6.5 C colder
    const hill = obs({ stationId: "H", value: 18.5, elevM: 1000 });
    const flat = ring([25, 25, 25]).map((o) => ({ ...o, elevM: 0 }));
    expect(flagsOf(qcTemperature([hill, ...flat], { now: NOW, cityElevM: 0 }).observations, 0)).not.toContain("qc:spatial");
    expect(flagsOf(qcTemperature([hill, ...flat], { now: NOW }).observations, 0)).toContain("qc:spatial");
  });
});

describe("qcPassed and pass rate", () => {
  it("rejects only the reject-class flags", () => {
    expect(QC_REJECT_FLAGS).toEqual(
      expect.arrayContaining(["qc:range", "qc:climate-range", "qc:stale", "qc:future", "qc:duplicate", "qc:flatline", "qc:spatial"]),
    );
    expect(QC_REJECT_FLAGS).not.toContain("qc:step");
    expect(qcPassed(obs({ flags: ["qc:step"] }))).toBe(true);
    expect(qcPassed(obs({ flags: ["qc:range"] }))).toBe(false);
  });
  it("computes the QC pass rate per source", () => {
    const rate = qcPassRateBySource([obs({ source: "a" }), obs({ source: "a", flags: ["qc:range"] }), obs({ source: "b" }), obs({ source: "b" })]);
    expect(rate).toEqual({ a: 0.5, b: 1 });
  });
});

describe("crossFieldCheck (P2-02 cross-field sanity)", () => {
  it("snow code with temp > 5 C: flag and ignore the code", () => {
    const r = crossFieldCheck({ tempC: 30, code: 73 });
    expect(r.flags).toContain("qc:snow-warm");
    expect(r.ignoreCode).toBe(true);
    expect(crossFieldCheck({ tempC: 5, code: 73 }).ignoreCode).toBe(false);
    expect(crossFieldCheck({ tempC: 5.1, code: 85 }).ignoreCode).toBe(true);
  });
  it("thunderstorm with 0 % cloud cover: flag and ignore the code", () => {
    const r = crossFieldCheck({ tempC: 25, code: 95, cloudCoverPct: 0 });
    expect(r.flags).toContain("qc:thunder-clear-sky");
    expect(r.ignoreCode).toBe(true);
    expect(crossFieldCheck({ tempC: 25, code: 95, cloudCoverPct: 40 }).ignoreCode).toBe(false);
    expect(crossFieldCheck({ tempC: 25, code: 95 }).ignoreCode).toBe(false);
  });
  it("negative precipitation: flag and ignore the precipitation field", () => {
    const r = crossFieldCheck({ tempC: 25, code: 61, precipMmH: -0.2 });
    expect(r.flags).toContain("qc:precip-negative");
    expect(r.ignorePrecip).toBe(true);
    expect(r.ignoreCode).toBe(false);
  });
  it("clean input has no flags", () => {
    expect(crossFieldCheck({ tempC: 20, code: 2, cloudCoverPct: 30, precipMmH: 0 })).toEqual({ flags: [], ignoreCode: false, ignorePrecip: false });
  });
});
