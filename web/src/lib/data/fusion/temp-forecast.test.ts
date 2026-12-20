// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  boundedWeights,
  fuseForecast,
  isReliable,
  trimmedOrMedian,
  type FusionContext,
  type SourceForecast,
} from "./temp-forecast";

const ISSUED = new Date("2026-07-01T00:00:00Z");
const H = (h: number) => new Date(ISSUED.getTime() + h * 3600000).toISOString();
const series = (source: string, temps: number[], over: Partial<SourceForecast> = {}): SourceForecast => ({
  source,
  points: temps.map((tempC, i) => ({ t: H(i), tempC })),
  qcPassRate: 1,
  fresh: true,
  ...over,
});
const BASE = "open-meteo:best_match";
const ctxOf = (sources: SourceForecast[], extra: Partial<FusionContext> = {}): FusionContext => ({
  issuedAt: ISSUED,
  tz: "UTC",
  baselineSource: BASE,
  sources,
  ...extra,
});

describe("trimmedOrMedian (M2 core)", () => {
  it("median for fewer than 5 values", () => {
    expect(trimmedOrMedian([20, 22, 40])).toBe(22);
    expect(trimmedOrMedian([20, 24])).toBe(22);
  });
  it("drops the highest and lowest from 5 values", () => {
    expect(trimmedOrMedian([10, 20, 21, 22, 50])).toBe(21);
  });
});

describe("boundedWeights (M3 core)", () => {
  it("sums to 1 and every weight sits between 0.5/n and 2/n", () => {
    for (const raw of [[1, 1, 1], [100, 1, 1], [1, 0.01], [5, 4, 3, 2, 1], [1000, 1, 1, 1, 1, 1]]) {
      const w = boundedWeights(raw);
      const n = raw.length;
      expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      for (const x of w) {
        expect(x).toBeGreaterThanOrEqual(Math.min(0.5 / n, 1 / n) - 1e-12);
        expect(x).toBeLessThanOrEqual(Math.min(1, 2 / n) + 1e-12);
      }
    }
  });
  it("equal inputs give equal weights, a single source gets weight 1", () => {
    expect(boundedWeights([2, 2, 2, 2]).every((x) => Math.abs(x - 0.25) < 1e-12)).toBe(true);
    expect(boundedWeights([7])).toEqual([1]);
  });
  it("keeps the order of the raw weights", () => {
    const w = boundedWeights([4, 3, 2, 1]);
    for (let i = 1; i < w.length; i++) expect(w[i - 1]).toBeGreaterThanOrEqual(w[i] - 1e-12);
  });
  it("no source is zeroed and none dominates, even with an extreme raw weight", () => {
    const w = boundedWeights([1e9, 1, 1, 1]);
    expect(Math.min(...w)).toBeGreaterThan(0.1);
    expect(Math.max(...w)).toBeLessThanOrEqual(0.5 + 1e-12);
  });
});

describe("isReliable (P2-05)", () => {
  it("needs QC pass rate of at least 95 %, freshness, and MAE within 1.5x the best", () => {
    expect(isReliable({ qcPassRate: 0.95, fresh: true })).toEqual({ ok: true });
    expect(isReliable({ qcPassRate: 0.949, fresh: true })).toEqual({ ok: false, reason: "qc-pass-rate" });
    expect(isReliable({ qcPassRate: 1, fresh: false })).toEqual({ ok: false, reason: "stale" });
    expect(isReliable({ qcPassRate: 1, fresh: true, mae: 1.5, bestMae: 1 })).toEqual({ ok: true });
    expect(isReliable({ qcPassRate: 1, fresh: true, mae: 1.51, bestMae: 1 })).toEqual({ ok: false, reason: "mae" });
    expect(isReliable({ qcPassRate: 1, fresh: true, mae: undefined, bestMae: 1 })).toEqual({ ok: true });
  });
});

describe("fuseForecast M0 baseline", () => {
  it("returns best_match unchanged", () => {
    const out = fuseForecast("M0", ctxOf([series(BASE, [20, 21, 22]), series("dwd", [30, 30, 30])]));
    expect(out.points.map((p) => p.tempC)).toEqual([20, 21, 22]);
    expect(out.points[0]).toMatchObject({ n: 1, method: "M0", used: [BASE] });
  });
  it("is empty (not invented) when the baseline source is absent", () => {
    expect(fuseForecast("M0", ctxOf([series("dwd", [20])])).points).toEqual([]);
  });
});

describe("fuseForecast M1 equal-weight mean (shipping default)", () => {
  it("averages reliable sources per hour and reports spread, n and the sources used", () => {
    const out = fuseForecast("M1", ctxOf([series(BASE, [20, 20]), series("dwd", [22, 24]), series("ecmwf", [24, 25])]));
    expect(out.points[0]).toMatchObject({ tempC: 22, n: 3, spreadC: 4, method: "M1" });
    expect(out.points[1].tempC).toBeCloseTo(23, 1);
    expect(out.points[0].used.sort()).toEqual([BASE, "dwd", "ecmwf"].sort());
  });

  it("fusion of identical inputs returns that input (all methods)", () => {
    const identical = [series(BASE, [21.3, 18.7]), series("a", [21.3, 18.7]), series("b", [21.3, 18.7]), series("c", [21.3, 18.7])];
    for (const m of ["M0", "M1", "M2", "M3", "M4"] as const) {
      const out = fuseForecast(m, ctxOf(identical));
      expect(out.points.map((p) => p.tempC)).toEqual([21.3, 18.7]);
    }
  });

  it("excludes unreliable sources from the number but lists them with a reason", () => {
    const out = fuseForecast(
      "M1",
      ctxOf([series(BASE, [20]), series("dwd", [22]), series("flaky", [40], { qcPassRate: 0.8 }), series("old", [10], { fresh: false })]),
    );
    expect(out.points[0].tempC).toBe(21);
    expect(out.points[0].used.sort()).toEqual([BASE, "dwd"].sort());
    expect(out.excluded).toEqual(
      expect.arrayContaining([
        { source: "flaky", reason: "qc-pass-rate" },
        { source: "old", reason: "stale" },
      ]),
    );
  });

  it("excludes a source whose trailing MAE is worse than 1.5x the best at that lead bucket", () => {
    const stats = { [BASE]: { mae: { "0": 1 } }, dwd: { mae: { "0": 1.2 } }, bad: { mae: { "0": 3 } } };
    const out = fuseForecast("M1", ctxOf([series(BASE, [20]), series("dwd", [22]), series("bad", [40])], { stats }));
    expect(out.points[0].tempC).toBe(21);
    expect(out.points[0].used).not.toContain("bad");
    expect(out.excluded.some((e) => e.source === "bad" && e.reason.startsWith("mae"))).toBe(true);
  });

  it("falls back to the baseline, flagged, when nothing is reliable except it is itself unreliable", () => {
    const out = fuseForecast("M1", ctxOf([series(BASE, [20], { qcPassRate: 0.5 }), series("dwd", [22], { qcPassRate: 0.5 })]));
    expect(out.points[0]).toMatchObject({ tempC: 20, used: [BASE] });
    expect(out.points[0].flags).toContain("no-reliable-sources");
  });

  it("skips hours a source does not cover (n per hour)", () => {
    const out = fuseForecast("M1", ctxOf([series(BASE, [20, 20]), series("short", [24])]));
    expect(out.points[0].n).toBe(2);
    expect(out.points[1].n).toBe(1);
    expect(out.points[1].tempC).toBe(20);
  });

  it("flags disagreement when the spread is large and does not mutate its input", () => {
    const input = [series(BASE, [20]), series("dwd", [30])];
    const copy = JSON.stringify(input);
    const out = fuseForecast("M1", ctxOf(input));
    expect(out.points[0].flags).toContain("sources-disagree");
    expect(JSON.stringify(input)).toBe(copy);
  });
});

describe("fuseForecast M2 median / trimmed mean", () => {
  it("is not moved by one wild source", () => {
    const out = fuseForecast("M2", ctxOf([series(BASE, [20]), series("a", [22]), series("wild", [40])]));
    expect(out.points[0].tempC).toBe(22);
  });
});

describe("fuseForecast M3 inverse-error weighting", () => {
  const stats = { [BASE]: { mae: { "0": 1.5 } }, a: { mae: { "0": 1.2 } } };
  it("gives the lower-error source more weight; weights sum to 1", () => {
    const out = fuseForecast("M3", ctxOf([series(BASE, [20]), series("a", [26])], { stats }));
    const w = out.points[0].weights!;
    expect(w.a).toBeGreaterThan(w[BASE]);
    expect(w.a + w[BASE]).toBeCloseTo(1, 12);
    // 1/1.2 vs 1/1.5 -> 5/9 and 4/9 -> 26*5/9 + 20*4/9 = 23.33
    expect(out.points[0].tempC).toBe(23.3);
  });
  it("uses the lead bucket of each target hour", () => {
    const s = { [BASE]: { mae: { "0": 1, "3": 5 } }, a: { mae: { "0": 1, "3": 1 } } };
    const out = fuseForecast("M3", ctxOf([series(BASE, [20, 20, 20, 20]), series("a", [30, 30, 30, 30])], { stats: s }));
    expect(out.points[0].weights![BASE]).toBeCloseTo(0.5, 6);
    // lead 3: baseline MAE 5 is more than 1.5x the best (1), so it is out of the number
    expect(out.points[3].used).toEqual(["a"]);
  });
  it("with no MAE statistics at all it is the equal-weight mean", () => {
    const out = fuseForecast("M3", ctxOf([series(BASE, [20]), series("a", [24])]));
    expect(out.points[0].tempC).toBe(22);
  });
  it("floors tiny errors so one near-perfect source cannot take everything", () => {
    const s = { [BASE]: { mae: { "0": 3 } }, a: { mae: { "0": 0.0001 } }, b: { mae: { "0": 3 } } };
    // b and BASE stay reliable only if within 1.5x best; widen the bar for this test
    const out = fuseForecast("M3", ctxOf([series(BASE, [20]), series("a", [30]), series("b", [20])], { stats: s, options: { maeFactor: 1e6 } }));
    expect(out.points[0].weights!.a).toBeLessThanOrEqual(2 / 3 + 1e-9);
  });
});

describe("fuseForecast M4 bias-corrected M3", () => {
  it("subtracts the shrunk per-hour bias of a source before weighting", () => {
    // source a runs 2 C warm at 00 UTC with 90 samples: shrink 90 / (90 + 10) = 0.9 -> 1.8 C removed
    const stats = { a: { biasByHour: [{ bias: 2, n: 90 }, ...Array(23).fill(undefined)] } };
    const out = fuseForecast("M4", ctxOf([series(BASE, [20]), series("a", [24])], { stats }));
    expect(out.points[0].tempC).toBeCloseTo((20 + 22.2) / 2, 1);
  });
  it("does nothing for a source with no bias statistics", () => {
    const out = fuseForecast("M4", ctxOf([series(BASE, [20]), series("a", [24])]));
    expect(out.points[0].tempC).toBe(22);
  });
  it("hour of day follows the city time zone", () => {
    // 00:00 UTC is 05:30 in Asia/Kolkata: local hour 5; the stats hold bias only for hour 5
    const biasByHour = Array(24).fill(undefined);
    biasByHour[5] = { bias: 4, n: 990 };
    const out = fuseForecast("M4", ctxOf([series(BASE, [20]), series("a", [24])], { tz: "Asia/Kolkata", stats: { a: { biasByHour } } }));
    expect(out.points[0].tempC).toBeLessThan(22);
  });
});
