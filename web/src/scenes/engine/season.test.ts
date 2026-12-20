// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BLEND_DAYS, localDate, ordinalOfMD, pickIndex, seasonWeights, validateCalendar } from "./season.ts";
import { dayWeight } from "./time.ts";
import { hash2, mulberry32, noise1 } from "./prng.ts";
import type { SeasonLook } from "./types.ts";

const look = (id: string, from: string, to: string): SeasonLook => ({ id, from, to, flora: "leafy" });

const FOUR: SeasonLook[] = [look("spring", "03-01", "05-31"), look("summer", "06-01", "08-31"), look("autumn", "09-01", "11-30"), look("winter", "12-01", "02-29")];
const MONSOON: SeasonLook[] = [look("pre", "03-01", "05-31"), look("monsoon", "06-01", "09-30"), look("clear", "10-01", "02-29")];
// Southern hemisphere: same ids, flipped dates.
const SOUTH: SeasonLook[] = [look("summer", "12-01", "02-29"), look("autumn", "03-01", "05-31"), look("winter", "06-01", "08-31"), look("spring", "09-01", "11-30")];

function daysOfYear(y: number): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let t = Date.UTC(y, 0, 1); new Date(t).getUTCFullYear() === y; t += 86_400_000) {
    const d = new Date(t);
    out.push([y, d.getUTCMonth() + 1, d.getUTCDate()]);
  }
  return out;
}

describe("mulberry32 / hash (P5-03)", () => {
  it("is deterministic per seed and differs across seeds", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const c = mulberry32(43);
    const sa = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(sa);
    expect(Array.from({ length: 5 }, c)).not.toEqual(sa);
    for (const v of sa) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it("hash2 and noise1 are pure", () => {
    expect(hash2(3, 4, 5)).toBe(hash2(3, 4, 5));
    expect(noise1(10.5, 8, 1)).toBe(noise1(10.5, 8, 1));
    expect(Math.abs(noise1(33.3, 12, 9))).toBeLessThanOrEqual(1);
  });
});

describe("calendar validation", () => {
  it("accepts calendars that cover every day once, including wrap across New Year", () => {
    expect(validateCalendar(FOUR)).toEqual([]);
    expect(validateCalendar(MONSOON)).toEqual([]);
    expect(validateCalendar(SOUTH)).toEqual([]);
    expect(validateCalendar([look("only", "01-01", "12-31")])).toEqual([]);
  });
  it("rejects gaps, overlaps and too-short seasons", () => {
    expect(validateCalendar([look("a", "01-01", "06-30"), look("b", "07-02", "12-31")]).join()).toMatch(/not covered/);
    expect(validateCalendar([look("a", "01-01", "07-05"), look("b", "07-01", "12-31")]).join()).toMatch(/covered 2 times/);
    expect(validateCalendar([look("a", "01-01", "12-20"), look("b", "12-21", "12-31")]).join()).toMatch(/shorter/);
    expect(validateCalendar([]).length).toBeGreaterThan(0);
  });
  it("converts MM-DD on the leap basis", () => {
    expect(ordinalOfMD("01-01")).toBe(0);
    expect(ordinalOfMD("02-29")).toBe(59);
    expect(ordinalOfMD("03-01")).toBe(60);
    expect(ordinalOfMD("12-31")).toBe(365);
  });
});

describe("seasonWeights (P5-11)", () => {
  it("returns valid weights summing to 1 for every date of leap and non-leap years", () => {
    for (const cal of [FOUR, MONSOON, SOUTH]) {
      for (const y of [2024, 2026]) {
        for (const [yy, m, d] of daysOfYear(y)) {
          const w = new Float32Array(cal.length);
          seasonWeights(cal, yy, m, d, w);
          let s = 0;
          for (const v of w) {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(1 + 1e-6);
            s += v;
          }
          expect(s).toBeCloseTo(1, 5);
        }
      }
    }
  });

  it("is continuous: day-to-day change stays inside the smoothstep slope bound", () => {
    // smoothstep over 14 days has a peak slope of 1.5 / 14 per day (BUILD_STATUS Q6).
    const bound = 1.5 / BLEND_DAYS + 1e-4;
    for (const cal of [FOUR, MONSOON, SOUTH]) {
      for (const y of [2024, 2026]) {
        let prev: Float32Array | null = null;
        for (const [yy, m, d] of daysOfYear(y)) {
          const w = new Float32Array(cal.length);
          seasonWeights(cal, yy, m, d, w);
          if (prev) for (let i = 0; i < w.length; i++) expect(Math.abs(w[i] - prev[i])).toBeLessThanOrEqual(bound * (m === 3 && d === 1 && y === 2026 ? 2 : 1));
          prev = w;
        }
      }
    }
  });

  it("is one-hot in mid season and a 50/50 blend at the boundary", () => {
    const w = new Float32Array(4);
    seasonWeights(FOUR, 2026, 4, 15, w);
    expect(Array.from(w)).toEqual([1, 0, 0, 0]);
    seasonWeights(FOUR, 2026, 6, 1, w);
    expect(w[0] + w[1]).toBeCloseTo(1, 5);
    expect(w[1]).toBeGreaterThan(0.3);
    expect(w[1]).toBeLessThan(0.7);
    seasonWeights(FOUR, 2026, 6, 20, w);
    expect(w[1]).toBe(1);
  });

  it("wraps across New Year and flips for the southern hemisphere", () => {
    const w = new Float32Array(4);
    seasonWeights(FOUR, 2026, 12, 31, w);
    expect(w[3]).toBe(1);
    seasonWeights(FOUR, 2027, 1, 1, w);
    expect(w[3]).toBe(1);
    const n = new Float32Array(4);
    const s = new Float32Array(4);
    seasonWeights(FOUR, 2026, 7, 15, n);
    seasonWeights(SOUTH, 2026, 7, 15, s);
    expect(FOUR[n.indexOf(1)].id).toBe("summer");
    expect(SOUTH[s.indexOf(1)].id).toBe("winter");
  });

  it("handles leap day", () => {
    const w = new Float32Array(4);
    seasonWeights(FOUR, 2024, 2, 29, w);
    expect(w[3]).toBeGreaterThan(0.5);
    expect(w[0] + w[3]).toBeCloseTo(1, 5);
  });

  it("flora variants change gradually: instance thresholds flip one by one across the blend", () => {
    const thr = Array.from({ length: 50 }, (_, i) => (i + 0.5) / 50);
    const share = (m: number, d: number) => {
      const w = new Float32Array(4);
      seasonWeights(FOUR, 2026, m, d, w);
      return thr.filter((t) => pickIndex(w, t) >= 1).length;
    };
    const before = share(5, 20);
    const mid = share(6, 1);
    const after = share(6, 15);
    expect(before).toBe(0);
    expect(mid).toBeGreaterThan(5);
    expect(mid).toBeLessThan(45);
    expect(after).toBe(50);
  });

  it("maps local dates per timezone, including midnight rollover", () => {
    const t = Date.UTC(2026, 6, 14, 20, 0, 0); // 14 Jul 20:00 UTC
    expect(localDate("Asia/Kolkata", t)).toEqual({ y: 2026, m: 7, d: 15 }); // 01:30 next day
    expect(localDate("America/New_York", t)).toEqual({ y: 2026, m: 7, d: 14 });
    expect(localDate("Australia/Sydney", t)).toEqual({ y: 2026, m: 7, d: 15 });
    expect(localDate("Asia/Singapore", Date.UTC(2026, 11, 31, 16, 30))).toEqual({ y: 2027, m: 1, d: 1 });
    // DST day in Berlin: 29 Mar 2026 01:30 UTC is 03:30 local, still the 29th.
    expect(localDate("Europe/Berlin", Date.UTC(2026, 2, 29, 1, 30))).toEqual({ y: 2026, m: 3, d: 29 });
  });
});

describe("dayWeight (P5-08)", () => {
  const sunrise = "2026-07-15T00:30:00Z";
  const sunset = "2026-07-15T13:30:00Z";
  it("is full day at noon, full night at midnight, half at sunrise", () => {
    expect(dayWeight(Date.parse("2026-07-15T07:00:00Z"), sunrise, sunset, true)).toBe(1);
    expect(dayWeight(Date.parse("2026-07-15T20:00:00Z"), sunrise, sunset, false)).toBe(0);
    expect(dayWeight(Date.parse(sunrise), sunrise, sunset, true)).toBeCloseTo(0.5, 2);
    expect(dayWeight(Date.parse(sunset), sunrise, sunset, true)).toBeCloseTo(0.5, 2);
  });
  it("crossfades over exactly +-30 minutes", () => {
    const t = Date.parse(sunrise);
    expect(dayWeight(t - 31 * 60_000, sunrise, sunset, true)).toBe(0);
    expect(dayWeight(t + 31 * 60_000, sunrise, sunset, true)).toBe(1);
    const a = dayWeight(t - 10 * 60_000, sunrise, sunset, true);
    const b = dayWeight(t + 10 * 60_000, sunrise, sunset, true);
    expect(a).toBeLessThan(0.5);
    expect(b).toBeGreaterThan(0.5);
  });
  it("copes with a snapshot whose sunrise is from an earlier day, and falls back to isDay", () => {
    expect(dayWeight(Date.parse("2026-07-16T07:00:00Z"), sunrise, sunset, true)).toBe(1);
    expect(dayWeight(Date.parse("2026-07-16T20:00:00Z"), sunrise, sunset, false)).toBe(0);
    expect(dayWeight(0, undefined, undefined, true)).toBe(1);
    expect(dayWeight(0, "junk", "junk", false)).toBe(0);
  });
});
