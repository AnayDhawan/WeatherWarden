// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Observation, Variable } from "../types";
import { AQ_BLOCKING_FLAGS, isAqBlocked, qcAirQuality, windowCompleteness } from "./aq";

const NOW = new Date("2026-11-26T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

function obs(over: Partial<Observation> & { value: number; hAgo?: number }): Observation {
  const { hAgo = 0, ...rest } = over;
  return {
    variable: "pm25_ugm3",
    validAt: hoursAgo(hAgo),
    windowMin: 60,
    source: "test",
    stationId: "S1",
    lat: 19.07,
    lon: 72.87,
    flags: [],
    ...rest,
  };
}

/** A station series, newest first in time order irrelevant to the function. */
function series(values: number[], variable: Variable = "pm25_ugm3", stationId = "S1"): Observation[] {
  return values.map((value, i) => obs({ value, hAgo: i, variable, stationId }));
}

const flagsOf = (r: ReturnType<typeof qcAirQuality>, i: number) => r.observations[i].flags;

describe("qcAirQuality: each rule has a failing input", () => {
  it("range: implausibly large values are flagged and blocked", () => {
    const r = qcAirQuality([obs({ value: 5000 })], { now: NOW });
    expect(flagsOf(r, 0)).toContain("qc:range");
    expect(r.passed).toHaveLength(0);
  });

  it("range: non-finite values are flagged and blocked", () => {
    const r = qcAirQuality([obs({ value: Number.NaN })], { now: NOW });
    expect(flagsOf(r, 0)).toContain("qc:range");
    expect(r.passed).toHaveLength(0);
  });

  it("negative: values below zero are flagged and blocked", () => {
    const r = qcAirQuality([obs({ value: -3 })], { now: NOW });
    expect(flagsOf(r, 0)).toContain("qc:negative");
    expect(r.passed).toHaveLength(0);
  });

  it("stale: older than 3 h is flagged but not blocked, because older hours are needed for NowCast and 24 h means; 3 h exactly is not stale", () => {
    const r = qcAirQuality([obs({ value: 20, hAgo: 3.2 }), obs({ value: 20, hAgo: 3, stationId: "S2" })], { now: NOW });
    expect(flagsOf(r, 0)).toContain("qc:stale");
    expect(flagsOf(r, 1)).not.toContain("qc:stale");
    expect(AQ_BLOCKING_FLAGS).not.toContain("qc:stale");
    expect(r.passed).toHaveLength(2);
  });

  it("future: timestamps more than 10 min ahead of now are flagged and blocked", () => {
    const r = qcAirQuality([obs({ value: 20, hAgo: -1 })], { now: NOW });
    expect(flagsOf(r, 0)).toContain("qc:future");
    expect(r.passed).toHaveLength(0);
  });

  it("duplicate: same source, station, variable and time keeps the first only", () => {
    const r = qcAirQuality([obs({ value: 20 }), obs({ value: 21 })], { now: NOW });
    expect(flagsOf(r, 0)).not.toContain("qc:duplicate");
    expect(flagsOf(r, 1)).toContain("qc:duplicate");
    expect(r.passed).toHaveLength(1);
  });

  it("flatline: 6 identical consecutive hourly readings are flagged and blocked; 5 are not", () => {
    const six = qcAirQuality(series([33, 33, 33, 33, 33, 33, 41]), { now: NOW });
    expect(six.observations.slice(0, 6).every((o) => o.flags.includes("qc:flatline"))).toBe(true);
    expect(six.observations[6].flags).not.toContain("qc:flatline");
    const five = qcAirQuality(series([33, 33, 33, 33, 33, 41, 42]), { now: NOW });
    expect(five.observations.some((o) => o.flags.includes("qc:flatline"))).toBe(false);
  });

  it("flatline needs consecutive hours: identical values across a 5 h gap do not count", () => {
    const sparse = [0, 1, 2, 9, 10, 11].map((h) => obs({ value: 33, hAgo: h }));
    const r = qcAirQuality(sparse, { now: NOW });
    expect(r.observations.some((o) => o.flags.includes("qc:flatline"))).toBe(false);
  });

  it("spike: more than 5x the rolling median and above 3 sigma is flagged but NOT blocked", () => {
    // 12 quiet hours around 10 ug/m3 then 200 now
    const quiet = [10, 11, 9, 10, 12, 10, 11, 9, 10, 12, 10, 11];
    const all = [obs({ value: 200, hAgo: 0 }), ...quiet.map((v, i) => obs({ value: v, hAgo: i + 1 }))];
    const r = qcAirQuality(all, { now: NOW });
    expect(flagsOf(r, 0)).toContain("qc:spike");
    expect(r.passed.some((o) => o.value === 200)).toBe(true); // flagged, not dropped
    expect(AQ_BLOCKING_FLAGS).not.toContain("qc:spike");
  });

  it("spike: a plain rise below 5x the median is not flagged", () => {
    const quiet = [10, 11, 9, 10, 12, 10, 11, 9, 10, 12, 10, 11];
    const all = [obs({ value: 40, hAgo: 0 }), ...quiet.map((v, i) => obs({ value: v, hAgo: i + 1 }))];
    expect(qcAirQuality(all, { now: NOW }).observations[0].flags).not.toContain("qc:spike");
  });

  it("spike: needs 6 prior points to judge", () => {
    const all = [obs({ value: 500, hAgo: 0 }), obs({ value: 10, hAgo: 1 }), obs({ value: 10, hAgo: 2 })];
    expect(qcAirQuality(all, { now: NOW }).observations[0].flags).not.toContain("qc:spike");
  });

  it("PM2.5 above 1.1 x PM10 at the same station and time is flagged on both, not blocked", () => {
    const r = qcAirQuality([obs({ value: 60, variable: "pm25_ugm3" }), obs({ value: 50, variable: "pm10_ugm3" })], { now: NOW });
    expect(flagsOf(r, 0)).toContain("qc:pm25-gt-pm10");
    expect(flagsOf(r, 1)).toContain("qc:pm25-gt-pm10");
    expect(r.passed).toHaveLength(2);
  });

  it("PM2.5 at or below 1.1 x PM10 is not flagged", () => {
    const r = qcAirQuality([obs({ value: 55, variable: "pm25_ugm3" }), obs({ value: 50, variable: "pm10_ugm3" })], { now: NOW });
    expect(flagsOf(r, 0)).not.toContain("qc:pm25-gt-pm10");
  });
});

describe("qcAirQuality: contract", () => {
  it("never mutates its input (deep frozen input does not throw)", () => {
    const input = Object.freeze(series([20, 21, 22]).map((o) => Object.freeze({ ...o, flags: Object.freeze([]) as unknown as string[] })));
    expect(() => qcAirQuality(input, { now: NOW })).not.toThrow();
    expect(input[0].flags).toEqual([]);
  });

  it("returns one output per input, in order, as new objects, keeping existing flags", () => {
    const a = obs({ value: 20, flags: ["adapter:note"] });
    const r = qcAirQuality([a], { now: NOW });
    expect(r.observations).toHaveLength(1);
    expect(r.observations[0]).not.toBe(a);
    expect(r.observations[0].flags).toContain("adapter:note");
  });

  it("passes non air-quality variables through untouched", () => {
    const t = obs({ value: 999, variable: "temp_c" });
    const r = qcAirQuality([t], { now: NOW });
    expect(r.observations[0].flags).toEqual([]);
    expect(r.passed).toHaveLength(0); // temperature is not this module's business
    expect(r.observations).toHaveLength(1);
  });

  it("a clean fresh observation passes with no flags", () => {
    const r = qcAirQuality([obs({ value: 22.5 })], { now: NOW });
    expect(r.passed).toHaveLength(1);
    expect(r.passed[0].flags).toEqual([]);
    expect(isAqBlocked(r.passed[0])).toBe(false);
  });

  it("summary counts each flag", () => {
    const r = qcAirQuality([obs({ value: -1 }), obs({ value: 5000, stationId: "S2" })], { now: NOW });
    expect(r.summary["qc:negative"]).toBe(1);
    expect(r.summary["qc:range"]).toBe(1);
  });
});

describe("windowCompleteness (>= 75 % of hours in a 24 h window)", () => {
  it("18 of 24 hours passes, 17 fails", () => {
    const ok = windowCompleteness(series(Array(18).fill(20).map((v, i) => v + i)), { stationId: "S1", variable: "pm25_ugm3", asOf: NOW });
    expect(ok.hoursWithData).toBe(18);
    expect(ok.ok).toBe(true);
    const bad = windowCompleteness(series(Array(17).fill(20).map((v, i) => v + i)), { stationId: "S1", variable: "pm25_ugm3", asOf: NOW });
    expect(bad.ok).toBe(false);
    expect(bad.fraction).toBeCloseTo(17 / 24, 10);
  });

  it("ignores other stations and variables and counts an hour once", () => {
    const o = [...series([1, 2, 3]), ...series([1, 2, 3], "pm10_ugm3"), ...series([1, 2, 3], "pm25_ugm3", "S2"), obs({ value: 9, hAgo: 0.2 })];
    const r = windowCompleteness(o, { stationId: "S1", variable: "pm25_ugm3", asOf: NOW });
    expect(r.hoursWithData).toBe(3);
  });
});
