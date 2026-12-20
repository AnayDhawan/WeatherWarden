// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { deriveCondition, rainIntensityFromRate } from "./condition";

const base = { tempC: 20, snowLive: true } as const;

describe("rainIntensityFromRate (AMS Glossary: light < 2.5, moderate 2.5-7.6, heavy > 7.6 mm/h)", () => {
  it("bands", () => {
    expect(rainIntensityFromRate(0)).toBe(0);
    expect(rainIntensityFromRate(0.1)).toBe(1);
    expect(rainIntensityFromRate(2.49)).toBe(1);
    expect(rainIntensityFromRate(2.5)).toBe(2);
    expect(rainIntensityFromRate(7.6)).toBe(2);
    expect(rainIntensityFromRate(7.61)).toBe(3);
  });
});

describe("deriveCondition: model code only", () => {
  it("uses the WMO table", () => {
    expect(deriveCondition({ ...base, code: 0 })).toMatchObject({ sky: "clear", precip: "none", intensity: 0 });
    expect(deriveCondition({ ...base, code: 65 })).toMatchObject({ precip: "rain", intensity: 3 });
    expect(deriveCondition({ ...base, code: 45 }).fog).toBe(true);
  });
  it("unknown code: overcast with flag", () => {
    const c = deriveCondition({ ...base, code: 1234 });
    expect(c.sky).toBe("overcast");
    expect(c.flags).toContain("unknown-code");
  });
});

describe("deriveCondition: station precipitation wins over the model code", () => {
  it("observed rain overrides a model dry code, intensity from the rate", () => {
    const c = deriveCondition({ ...base, code: 1, precipMmH: 5 });
    expect(c).toMatchObject({ precip: "rain", intensity: 2, sky: "overcast" });
    expect(c.flags).toContain("obs-overrides-model-precip");
  });
  it("observed dry overrides a model rain code", () => {
    const c = deriveCondition({ ...base, code: 63, precipMmH: 0 });
    expect(c).toMatchObject({ precip: "none", intensity: 0, storm: false });
    expect(c.flags).toContain("obs-overrides-model-precip");
  });
  it("observed rain agreeing with the model code adds no override flag and keeps the model's precip type", () => {
    const c = deriveCondition({ ...base, code: 61, precipMmH: 1 });
    expect(c.flags).not.toContain("obs-overrides-model-precip");
    expect(c.precip).toBe("rain");
    expect(c.intensity).toBe(1);
  });
  it("observed precip at or below freezing is snow only where snow is live", () => {
    expect(deriveCondition({ tempC: -3, code: 3, precipMmH: 1, snowLive: true }).precip).toBe("snow");
    expect(deriveCondition({ tempC: -3, code: 3, precipMmH: 1, snowLive: false }).precip).toBe("rain");
  });
  it("negative precipitation is ignored and flagged, the model code stands", () => {
    const c = deriveCondition({ ...base, code: 61, precipMmH: -1 });
    expect(c.precip).toBe("rain");
    expect(c.flags).toContain("qc:precip-negative");
  });
  it("a model thunderstorm with observed dry loses the storm (scene and text must agree)", () => {
    expect(deriveCondition({ ...base, code: 95, precipMmH: 0 }).storm).toBe(false);
  });
});

describe("deriveCondition: impossible-weather guard", () => {
  it("snow code in Mumbai at 30 C: downgraded to overcast with flag, and logged", () => {
    const log = vi.fn();
    const c = deriveCondition({ tempC: 30, code: 73, snowLive: false }, { log });
    expect(c).toMatchObject({ sky: "overcast", precip: "none", intensity: 0, fog: false, storm: false });
    expect(c.flags).toContain("impossible-weather-downgraded");
    expect(log).toHaveBeenCalledTimes(1);
  });
  it("snow code where snow is not live, even when cold: downgraded", () => {
    const c = deriveCondition({ tempC: 2, code: 71, snowLive: false });
    expect(c.precip).toBe("none");
    expect(c.flags).toContain("impossible-weather-downgraded");
  });
  it("snow at 5 C where snow is live: allowed; above 5 C: downgraded", () => {
    expect(deriveCondition({ tempC: 5, code: 73, snowLive: true }).precip).toBe("snow");
    const warm = deriveCondition({ tempC: 5.1, code: 73, snowLive: true });
    expect(warm.precip).toBe("none");
    expect(warm.flags).toContain("impossible-weather-downgraded");
  });
  it("freezing rain in a no-snow city is also impossible", () => {
    expect(deriveCondition({ tempC: 25, code: 66, snowLive: false }).flags).toContain("impossible-weather-downgraded");
  });
  it("thunderstorm code with 0 % cloud: code ignored, sky from cloud cover, flagged", () => {
    const c = deriveCondition({ ...base, code: 95, cloudCoverPct: 0 });
    expect(c.storm).toBe(false);
    expect(c.sky).toBe("clear");
    expect(c.flags).toContain("qc:thunder-clear-sky");
  });
  it("code ignored and no cloud cover known: overcast", () => {
    const c = deriveCondition({ tempC: 30, code: 75, snowLive: true });
    expect(c.sky).toBe("overcast");
  });
  it("normal rain in a no-snow city is untouched", () => {
    const c = deriveCondition({ tempC: 28, code: 63, snowLive: false });
    expect(c).toMatchObject({ precip: "rain", intensity: 2 });
    expect(c.flags).toEqual([]);
  });
});

describe("deriveCondition: invariants", () => {
  it("intensity is 0 whenever precip is none, never negative, and flags is always an array", () => {
    for (const code of [0, 1, 2, 3, 45, 48, 51, 61, 66, 71, 80, 85, 95, 99, 500]) {
      for (const snowLive of [true, false]) {
        for (const tempC of [-10, 0, 5, 30]) {
          for (const precipMmH of [undefined, 0, 0.4, 12]) {
            const c = deriveCondition({ tempC, code, snowLive, precipMmH });
            if (c.precip === "none") expect(c.intensity).toBe(0);
            expect(Array.isArray(c.flags)).toBe(true);
            if (c.storm) expect(c.precip).not.toBe("none");
          }
        }
      }
    }
  });
});
