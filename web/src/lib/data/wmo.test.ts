import { describe, expect, it } from "vitest";
import { WMO_CODES, wmoToCondition, WMO_DESCRIPTION } from "./wmo";

// Code list copied from https://open-meteo.com/en/docs ("WMO Weather interpretation codes (WW)"), checked 2026-11-26.
const OPEN_METEO_CODES = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 97, 99];

describe("wmoToCondition (P6-01, P2-08)", () => {
  it("covers every code Open-Meteo documents, and nothing else", () => {
    expect([...WMO_CODES].sort((a, b) => a - b)).toEqual(OPEN_METEO_CODES);
  });

  it("gives every code a description and a condition with no unknown flag", () => {
    for (const c of OPEN_METEO_CODES) {
      expect(WMO_DESCRIPTION[c]).toBeTruthy();
      const s = wmoToCondition(c);
      expect(s.flags).not.toContain("unknown-code");
    }
  });

  it("maps clear and cloud codes to dry skies", () => {
    expect(wmoToCondition(0)).toMatchObject({ sky: "clear", precip: "none", intensity: 0, fog: false, storm: false });
    expect(wmoToCondition(1).sky).toBe("clear");
    expect(wmoToCondition(2).sky).toBe("partly");
    expect(wmoToCondition(3)).toMatchObject({ sky: "overcast", precip: "none" });
  });

  it("maps fog codes to fog with no precipitation", () => {
    for (const c of [45, 48]) expect(wmoToCondition(c)).toMatchObject({ fog: true, precip: "none" });
  });

  it("scales rain intensity with the code", () => {
    expect(wmoToCondition(51)).toMatchObject({ precip: "rain", intensity: 1 });
    expect(wmoToCondition(55).intensity).toBe(2);
    expect(wmoToCondition(61).intensity).toBe(1);
    expect(wmoToCondition(63).intensity).toBe(2);
    expect(wmoToCondition(65).intensity).toBe(3);
    expect(wmoToCondition(80).intensity).toBe(1);
    expect(wmoToCondition(81).intensity).toBe(2);
    expect(wmoToCondition(82).intensity).toBe(3);
  });

  it("maps freezing drizzle and rain to sleet, snow codes to snow", () => {
    for (const c of [56, 57, 66, 67]) expect(wmoToCondition(c).precip).toBe("sleet");
    for (const c of [71, 73, 75, 77, 85, 86]) expect(wmoToCondition(c).precip).toBe("snow");
    expect(wmoToCondition(75).intensity).toBe(3);
  });

  it("marks thunderstorm codes as storm with heavy rain", () => {
    for (const c of [95, 96, 97, 99]) expect(wmoToCondition(c)).toMatchObject({ storm: true, precip: "rain" });
    expect(wmoToCondition(95).intensity).toBeGreaterThanOrEqual(2);
    expect(wmoToCondition(99).intensity).toBe(3);
  });

  it("maps an unknown code to overcast and flags it", () => {
    const s = wmoToCondition(1234);
    expect(s).toMatchObject({ sky: "overcast", precip: "none", intensity: 0, fog: false, storm: false });
    expect(s.flags).toContain("unknown-code");
  });

  it("returns a fresh object each call (callers may not mutate shared state)", () => {
    const a = wmoToCondition(63);
    a.flags.push("x");
    expect(wmoToCondition(63).flags).toEqual([]);
  });
});
