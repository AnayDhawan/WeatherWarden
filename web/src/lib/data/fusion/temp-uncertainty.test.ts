// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  applyBand,
  DISAGREE_SPREAD_C,
  getBand,
  leadBucket,
  LEAD_BUCKETS_H,
  MIN_PAIRED_HOURS,
  seasonOf,
  setBandStore,
  sourceSpread,
  sourcesDisagree,
  typicalErrorC,
  type BandTable,
} from "./temp-uncertainty";

describe("leadBucket", () => {
  it("uses the largest bucket not above the lead, capped at 72", () => {
    expect(LEAD_BUCKETS_H).toEqual([0, 3, 6, 12, 24, 48, 72]);
    expect(leadBucket(0)).toBe(0);
    expect(leadBucket(2.9)).toBe(0);
    expect(leadBucket(3)).toBe(3);
    expect(leadBucket(5)).toBe(3);
    expect(leadBucket(13)).toBe(12);
    expect(leadBucket(71)).toBe(48);
    expect(leadBucket(500)).toBe(72);
    expect(leadBucket(-4)).toBe(0);
  });
});

describe("seasonOf (meteorological month groups, by city-local date)", () => {
  it("maps local months", () => {
    expect(seasonOf(new Date("2026-01-15T12:00:00Z"), "UTC")).toBe("DJF");
    expect(seasonOf(new Date("2026-04-15T12:00:00Z"), "UTC")).toBe("MAM");
    expect(seasonOf(new Date("2026-07-15T12:00:00Z"), "UTC")).toBe("JJA");
    expect(seasonOf(new Date("2026-10-15T12:00:00Z"), "UTC")).toBe("SON");
    expect(seasonOf(new Date("2026-12-31T12:00:00Z"), "UTC")).toBe("DJF");
  });
  it("uses the city time zone (late UTC evening is already next month in Asia/Kolkata)", () => {
    expect(seasonOf(new Date("2026-05-31T20:00:00Z"), "UTC")).toBe("MAM");
    expect(seasonOf(new Date("2026-05-31T20:00:00Z"), "Asia/Kolkata")).toBe("JJA");
  });
});

describe("sourceSpread and disagreement", () => {
  it("min, max, spread", () => {
    expect(sourceSpread([20, 22.5, 21])).toEqual({ minC: 20, maxC: 22.5, spreadC: 2.5 });
    expect(sourceSpread([21])).toEqual({ minC: 21, maxC: 21, spreadC: 0 });
    expect(sourceSpread([])).toBeUndefined();
  });
  it("disagree strictly above the threshold, which is a [PROPOSED] constant", () => {
    expect(DISAGREE_SPREAD_C).toBeGreaterThan(0);
    expect(sourcesDisagree(DISAGREE_SPREAD_C)).toBe(false);
    expect(sourcesDisagree(DISAGREE_SPREAD_C + 0.1)).toBe(true);
    expect(sourcesDisagree(5, 6)).toBe(false);
  });
});

describe("getBand reads harness output, never hardcoded numbers", () => {
  const table: BandTable = {
    "24": { JJA: { loC: 1.8, hiC: 2.1, nPairs: 900 }, DJF: { loC: 2.5, hiC: 2.4, nPairs: 120 } },
  };

  it("returns undefined when no band store is registered or the city is unknown", () => {
    setBandStore(undefined);
    expect(getBand("mumbai", 24, "JJA")).toBeUndefined();
    setBandStore((city) => (city === "mumbai" ? table : undefined));
    expect(getBand("berlin", 24, "JJA")).toBeUndefined();
  });

  it("returns the band for city x lead bucket x season", () => {
    setBandStore((city) => (city === "mumbai" ? table : undefined));
    expect(getBand("mumbai", 24, "JJA")).toEqual({ loC: 1.8, hiC: 2.1, nPairs: 900 });
    expect(getBand("mumbai", 48, "JJA")).toBeUndefined();
    expect(getBand("mumbai", 24, "MAM")).toBeUndefined();
  });

  it("refuses a band built from fewer than 200 paired hours (P4-05 minimum sample rule)", () => {
    expect(MIN_PAIRED_HOURS).toBe(200);
    setBandStore(() => table);
    expect(getBand("mumbai", 24, "DJF")).toBeUndefined();
  });

  it("applyBand adds the empirical offsets, rounded to 0.1, and typicalErrorC is the larger side", () => {
    expect(applyBand(30, { loC: 1.8, hiC: 2.1, nPairs: 900 })).toEqual({ tempLo: 28.2, tempHi: 32.1 });
    expect(typicalErrorC({ loC: 1.8, hiC: 2.1, nPairs: 900 })).toBe(2.1);
    expect(applyBand(30, undefined)).toEqual({});
  });
});
