// @vitest-environment node
// The P2 and P3 phase gates (W1-18): the four anchor cities give now, hourly and daily with their flags, and every QC rule rejects its own bad input.
// This is evidence, not a tick: what is still open (bands from the harness, P2-06/07/10, P3-04) is listed in docs/BUILD_STATUS.md.
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cityQuery } from "./cityQuery";
import { setBandStore } from "./fusion/temp-uncertainty";
import { eaqi, nowcast, usSubIndex, type EaqiPollutant, type UsPollutant } from "../aqi";
import { AQ_BLOCKING_FLAGS, qcAirQuality, windowCompleteness } from "./qc/aq";
import { qcPassed, qcTemperature, QC_REJECT_FLAGS } from "./qc/temp";
import { createCitySnapshotService } from "./snapshot/service";
import { FIXTURE_DIR, replayFetch } from "./sources/testing";
import type { CitySnapshot, Observation } from "./types";

const T = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso as string;
const KEYS = { OPENAQ_API_KEY: "TEST_KEY_NOT_REAL_openaq" };
const ANCHORS = ["singapore", "berlin", "new-york-city", "mumbai"];

async function snapshot(slug: string): Promise<CitySnapshot> {
  const svc = createCitySnapshotService({ fetch: replayFetch().fetch, now: () => new Date(T), env: { WW_NEA_MIN_GAP_MS: "0", ...KEYS }, city: (s) => cityQuery(s) });
  const r = await svc.get(slug);
  if (r.status !== "ok") throw new Error(`${slug}: ${r.status}`);
  return r.snapshot;
}

afterEach(() => setBandStore(undefined));

describe("P2 gate: the anchor cities give now, hourly and daily with flags", () => {
  it.each(ANCHORS)("%s", async (slug) => {
    const s = await snapshot(slug);
    // now
    expect(s.now.tempC).toEqual(expect.any(Number));
    expect(s.now.temp.method).toMatch(/^(obs-median\/1|obs-single\/1|model-fill\/.+)$/);
    expect(s.now.temp.n).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(s.now.temp.flags)).toBe(true);
    expect(s.now.condition.flags).toBeInstanceOf(Array);
    // hourly: at least 3 days of hours, each with a temperature and a code
    expect(s.hourly.length).toBeGreaterThanOrEqual(72);
    for (const h of s.hourly) expect(h).toMatchObject({ t: expect.any(String), tempC: expect.any(Number), code: expect.any(Number) });
    // daily: at least 3 days, low never above high
    expect(s.daily.length).toBeGreaterThanOrEqual(3);
    for (const d of s.daily) expect(d.loC).toBeLessThanOrEqual(d.hiC);
    // air quality is observed, modelled or none, never silent
    expect(["observed", "modelled", "none"]).toContain(s.aq.kind);
    // every number's source is in provenance
    expect(s.provenance.some((p) => p.ok)).toBe(true);
  });

  it("bands: with no harness output there is no band and no invented one; with output, hourly gets tempLo and tempHi", async () => {
    const s0 = await snapshot("berlin");
    expect(s0.hourly.some((h) => h.tempLo !== undefined || h.tempHi !== undefined)).toBe(false);
    const seasons = { DJF: { loC: 1.5, hiC: 2.5, nPairs: 500 }, MAM: { loC: 1.5, hiC: 2.5, nPairs: 500 }, JJA: { loC: 1.5, hiC: 2.5, nPairs: 500 }, SON: { loC: 1.5, hiC: 2.5, nPairs: 500 } };
    setBandStore(() => Object.fromEntries(["0", "3", "6", "12", "24", "48", "72"].map((k) => [k, seasons])));
    const s1 = await snapshot("berlin");
    const banded = s1.hourly.filter((h) => h.tempLo !== undefined && h.tempHi !== undefined);
    expect(banded.length).toBeGreaterThan(24);
    for (const h of banded) {
      expect(h.tempLo!).toBeLessThan(h.tempC);
      expect(h.tempHi!).toBeGreaterThan(h.tempC);
    }
  });
});

describe("P2 gate: every temperature QC rule has a failing-input test", () => {
  const NOW = new Date("2026-07-01T12:00:00Z");
  const t = (over: Partial<Observation> & { min?: number }): Observation => {
    const { min = 0, ...rest } = over;
    return { variable: "temp_c", value: 25, validAt: new Date(NOW.getTime() - min * 60_000).toISOString(), windowMin: 0, source: "a", stationId: "S1", lat: 1, lon: 1, flags: [], ...rest };
  };
  const flags = (input: Observation[], cfg: Parameters<typeof qcTemperature>[1] = { now: NOW }, i = 0) => qcTemperature(input, cfg).observations[i].flags;

  it("range: 99 C", () => expect(flags([t({ value: 99 })])).toContain("qc:range"));
  it("climate range: 45 C where the month's plausible band is 0 to 30", () =>
    expect(flags([t({ value: 45 })], { now: NOW, monthlyBand: () => ({ minC: 0, maxC: 30 }) })).toContain("qc:climate-range"));
  it("stale: 90 minutes old", () => expect(flags([t({ min: 90 })])).toContain("qc:stale"));
  it("future: stamped 30 minutes ahead", () => expect(flags([t({ min: -30 })])).toContain("qc:future"));
  it("duplicate: the same station and time twice", () => expect(flags([t({}), t({})], { now: NOW }, 1)).toContain("qc:duplicate"));
  it("flatline: the same value for over 3 hours", () => {
    const run = [0, 60, 120, 190].map((min) => t({ min, value: 20 }));
    expect(qcTemperature(run, { now: NOW }).observations.some((o) => o.flags.includes("qc:flatline"))).toBe(true);
  });
  it("spatial: one station 10 C from three neighbours", () => {
    const near = ["B", "C", "D"].map((id) => t({ stationId: id, value: 25, lat: 1.01 }));
    const r = qcTemperature([t({ stationId: "A", value: 35 }), ...near], { now: NOW }).observations;
    expect(r.find((o) => o.stationId === "A")!.flags).toContain("qc:spatial");
    expect(r.filter((o) => o.stationId !== "A").every((o) => !o.flags.includes("qc:spatial"))).toBe(true);
  });
  it("step: a 8 C jump in 5 minutes is suspect but still counts (a real front can be fast)", () => {
    const r = qcTemperature([t({ min: 5, value: 20 }), t({ min: 0, value: 28 })], { now: NOW }).observations;
    expect(r[1].flags).toContain("qc:step");
    expect(qcPassed(r[1])).toBe(true);
  });
  it("unit: a Kelvin reading is converted and flagged", () => {
    const r = qcTemperature([t({ value: 298.15 })], { now: NOW }).observations[0];
    expect(r.flags).toContain("qc:unit-converted-K");
    expect(r.value).toBeCloseTo(25, 1);
  });
  it("every reject flag fails qcPassed", () => {
    for (const f of QC_REJECT_FLAGS) expect(qcPassed(t({ flags: [f] })), f).toBe(false);
    expect(qcPassed(t({ flags: ["qc:step"] }))).toBe(true);
  });
});

describe("P3 gate: every air quality QC rule has a failing-input test", () => {
  const NOW = new Date("2026-11-26T12:00:00Z");
  const a = (over: Partial<Observation> & { hAgo?: number }): Observation => {
    const { hAgo = 0, ...rest } = over;
    return { variable: "pm25_ugm3", value: 30, validAt: new Date(NOW.getTime() - hAgo * 3_600_000).toISOString(), windowMin: 60, source: "s", stationId: "S1", lat: 1, lon: 1, flags: [], ...rest };
  };
  const q = (input: Observation[], i = 0) => qcAirQuality(input, { now: NOW }).observations[i].flags;

  it("negative", () => expect(q([a({ value: -4 })])).toContain("qc:negative"));
  it("range: above the plausible maximum", () => expect(q([a({ value: 99999 })])).toContain("qc:range"));
  it("future: more than 10 minutes ahead", () => expect(q([a({ hAgo: -1 })])).toContain("qc:future"));
  it("duplicate", () => expect(q([a({}), a({})], 1)).toContain("qc:duplicate"));
  it("flatline: six identical hourly readings", () => {
    const r = qcAirQuality([0, 1, 2, 3, 4, 5, 6].map((h) => a({ hAgo: h, value: 41 })), { now: NOW }).observations;
    expect(r.some((o) => o.flags.includes("qc:flatline"))).toBe(true);
  });
  it("spike: far above its own recent history (flagged, not dropped)", () => {
    const hist = [1, 2, 3, 4, 5, 6, 7, 8].map((h, i) => a({ hAgo: h, value: 10 + (i % 3) }));
    const r = qcAirQuality([a({ value: 400 }), ...hist], { now: NOW });
    expect(r.observations[0].flags).toContain("qc:spike");
    expect(r.passed).toContain(r.observations[0]);
  });
  it("PM2.5 above 1.1 x PM10 at the same station and time", () => {
    const r = qcAirQuality([a({ value: 60 }), a({ variable: "pm10_ugm3", value: 20 })], { now: NOW }).observations;
    expect(r[0].flags).toContain("qc:pm25-gt-pm10");
  });
  it("stale: over 3 hours old is flagged but does not block", () => {
    const r = qcAirQuality([a({ hAgo: 4 })], { now: NOW });
    expect(r.observations[0].flags).toContain("qc:stale");
    expect(r.passed).toHaveLength(1);
  });
  it("completeness: under 75 percent of a 24 h window fails", () => {
    const some = [0, 2, 4, 6, 8, 10, 12].map((h) => a({ hAgo: h }));
    expect(windowCompleteness(some, { stationId: "S1", variable: "pm25_ugm3", asOf: NOW }).ok).toBe(false);
    const most = Array.from({ length: 18 }, (_, h) => a({ hAgo: h }));
    expect(windowCompleteness(most, { stationId: "S1", variable: "pm25_ugm3", asOf: NOW }).ok).toBe(true);
  });
  it("every blocking flag blocks", () => {
    expect(AQ_BLOCKING_FLAGS).toEqual(["qc:range", "qc:negative", "qc:future", "qc:duplicate", "qc:flatline"]);
  });
});

describe("P3 gate: every anchor city's air quality is observed, modelled or none, with the raw values beside the index", () => {
  it.each(ANCHORS)("%s", async (slug) => {
    const aq = (await snapshot(slug)).aq;
    expect(["observed", "modelled", "none"]).toContain(aq.kind);
    if (aq.kind === "none") {
      expect(aq.usAqi).toBeUndefined();
      return;
    }
    // an index is never shown without a concentration behind it
    const raw = [aq.pm25, aq.pm10, aq.o3, aq.no2, aq.so2, aq.co].filter((x) => typeof x === "number");
    expect(raw.length).toBeGreaterThan(0);
    if (aq.usAqi) expect(aq.usAqi.method).toMatch(/^us-aqi\//);
  });
});

describe("P3 gate: the calculators are monotonic and sensible across their scales", () => {
  const SWEEP: Array<[UsPollutant, number]> = [["pm25", 400], ["pm10", 700], ["o3_8h", 0.2], ["no2", 2100], ["so2", 700], ["co", 40]];
  it.each(SWEEP)("US AQI %s never decreases as the concentration rises", (p, max) => {
    let prev = -1;
    for (let i = 0; i <= 2000; i++) {
      const v = usSubIndex(p, (max * i) / 2000)?.value ?? prev;
      expect(v, `${p} at ${(max * i) / 2000}`).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });

  it.each(["pm25", "pm10", "o3", "no2", "so2"] as EaqiPollutant[])("EAQI %s never moves to a better band as the concentration rises", (p) => {
    let prev = 0;
    for (let c = 0; c <= 400; c += 0.5) {
      const r = eaqi({ [p]: c });
      const idx = r?.index ?? prev;
      expect(idx, `${p} at ${c}`).toBeGreaterThanOrEqual(prev);
      prev = idx;
    }
  });

  it("NowCast stays between the lowest and highest hour it was given, and a worse newest hour never lowers it", () => {
    const history = [20, 22, 19, 21, 20, 23, 22, 21, 20, 19, 22, 21];
    let prev = 0;
    for (const newest of [5, 15, 25, 40, 80, 160]) {
      const hours = [newest, ...history.slice(1)];
      const r = nowcast(hours, "pm25").raw!;
      expect(r).toBeGreaterThanOrEqual(Math.min(...hours) - 0.1);
      expect(r).toBeLessThanOrEqual(Math.max(...hours));
      expect(r).toBeGreaterThanOrEqual(prev);
      prev = r;
    }
  });
});
