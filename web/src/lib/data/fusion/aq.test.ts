// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Observation, Variable } from "../types";
import { buildCityAq } from "./aq";
import { AQ_SOURCE_TIERS, aqTierOf } from "./aq-tiers";
import { nowcast } from "../../aqi/nowcast";
import { usSubIndex } from "../../aqi/us";

const NOW = new Date("2026-11-26T12:00:00Z");
const CITY = { lat: 19.07, lon: 72.87, radiusKm: 25 };
const hAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

type Spec = { station: string; source?: string; dLat?: number; variable?: Variable; values: Array<number | null> };

/** values[i] is the reading i hours ago; null skips the hour. */
function make(specs: Spec[]): Observation[] {
  const out: Observation[] = [];
  for (const s of specs) {
    s.values.forEach((v, i) => {
      if (v === null) return;
      out.push({
        variable: s.variable ?? "pm25_ugm3",
        value: v,
        validAt: hAgo(i),
        windowMin: 60,
        source: s.source ?? "openaq",
        stationId: s.station,
        lat: CITY.lat + (s.dLat ?? 0.01),
        lon: CITY.lon,
        flags: [],
      });
    });
  }
  return out;
}
/** Distinct values so the QC flatline rule does not fire on test data. */
const wobble = (base: number, n = 24) => Array.from({ length: n }, (_, i) => base + (i % 3) * 0.1);

describe("buildCityAq: station aggregation", () => {
  it("takes the median across stations, reports n and the nearest distance, and says observed", () => {
    const o = make([
      { station: "A", dLat: 0.01, values: wobble(20) },
      { station: "B", dLat: 0.05, values: wobble(30) },
      { station: "C", dLat: 0.1, values: wobble(90) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.kind).toBe("observed");
    expect(r.aq.stationsUsed).toBe(3);
    expect(r.aq.pm25).toBeCloseTo(30, 0); // median of 20, 30, 90 (not the mean 46.7)
    expect(r.aq.nearestStationKm).toBeCloseTo(1.11, 1);
    expect(r.flags).not.toContain("single-station");
  });

  it("the same monitor from two sources counts once, and the direct source wins over the aggregator", () => {
    const o = make([
      { station: "consulate-via-openaq", source: "openaq", dLat: 0.01, values: wobble(40) },
      { station: "consulate", source: "airnow", dLat: 0.0101, values: wobble(41) },
      { station: "other", source: "openaq", dLat: 0.08, values: wobble(60) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.stationsUsed).toBe(2);
    expect(r.flags).toContain("colocated-collapsed");
    expect(r.aq.pm25).toBeCloseTo(50.5, 0); // median of the AirNow value (41.x) and the other station (60.x), not 3 stations
    const solo = buildCityAq(make([{ station: "a", source: "openaq", values: wobble(40) }, { station: "b", source: "airnow", dLat: 0.0101, values: wobble(42) }]), { now: NOW, city: CITY });
    expect(solo.aq.stationsUsed).toBe(1);
    expect(solo.flags).toContain("single-station");
  });

  it("two different sites of different sources stay two", () => {
    const o = make([
      { station: "a", source: "openaq", dLat: 0.01, values: wobble(40) },
      { station: "b", source: "airnow", dLat: 0.03, values: wobble(50) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.stationsUsed).toBe(2);
    expect(r.flags).not.toContain("colocated-collapsed");
  });

  it("fusion of identical inputs returns that input", () => {
    const o = make([
      { station: "A", values: wobble(25) },
      { station: "B", dLat: 0.02, values: wobble(25) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.pm25).toBe(25);
    expect(r.detail.hourly.pm25!.slice(0, 6)).toEqual(wobble(25, 6));
  });

  it("flags a single station", () => {
    const r = buildCityAq(make([{ station: "A", values: wobble(20) }]), { now: NOW, city: CITY });
    expect(r.aq.stationsUsed).toBe(1);
    expect(r.flags).toContain("single-station");
  });

  it("ignores stations outside the radius", () => {
    const o = make([
      { station: "near", dLat: 0.01, values: wobble(20) },
      { station: "far", dLat: 1.0, values: wobble(300) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.stationsUsed).toBe(1);
    expect(r.aq.pm25).toBeCloseTo(20, 0);
  });

  it("a robust median ignores one wild station", () => {
    const o = make([
      { station: "A", dLat: 0.01, values: wobble(20) },
      { station: "B", dLat: 0.02, values: wobble(22) },
      { station: "C", dLat: 0.03, values: wobble(400) },
    ]);
    expect(buildCityAq(o, { now: NOW, city: CITY }).aq.pm25).toBeCloseTo(22, 0);
  });

  it("raw concentrations are always present, with the data age in minutes", () => {
    const o = make([{ station: "A", values: [20.5, 21.2, 20.9] }, { station: "A", variable: "pm10_ugm3", values: [40, 41, 42] }]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.pm25).toBe(20.5);
    expect(r.aq.pm10).toBe(40);
    expect(r.aq.ageMin).toBe(0);
  });
});

describe("buildCityAq: US AQI from NowCast", () => {
  it("computes the headline index from the NowCast of the city hourly series", () => {
    const o = make([
      { station: "A", dLat: 0.01, values: wobble(20) },
      { station: "B", dLat: 0.02, values: wobble(30) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    const hourly = r.detail.hourly.pm25!;
    const nc = nowcast(hourly, "pm25");
    expect(r.aq.usAqi?.value).toBe(usSubIndex("pm25", nc.concentration!)?.value);
    expect(r.aq.usAqi?.method).toBe("us-aqi/2024-05");
    expect(r.aq.usAqi?.pollutant).toBe("pm25");
    expect(r.detail.nowcast.pm25?.concentration).toBe(nc.concentration);
  });

  it("gives no index and a flag when the NowCast is invalid (2 of the last 3 hours missing)", () => {
    const o = make([{ station: "A", values: [null, null, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29] }]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.usAqi).toBeUndefined();
    expect(r.flags).toContain("nowcast-invalid:pm25");
    expect(r.aq.pm25).toBe(20); // the raw value is still shown
  });
});

describe("buildCityAq: tiers and sources", () => {
  it("excludes aggregator (WAQI) and low-cost (PurpleAir) sources by default and says so", () => {
    const o = make([
      { station: "A", source: "openaq", values: wobble(20) },
      { station: "W", source: "waqi", values: wobble(200) },
      { station: "P", source: "purpleair", values: wobble(300) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.stationsUsed).toBe(1);
    expect(r.aq.pm25).toBeCloseTo(20, 0);
    expect(r.flags).toContain("source-disabled:waqi");
    expect(r.flags).toContain("source-disabled:purpleair");
  });

  it("excludes sources with no tier entry and says so", () => {
    const o = make([{ station: "A", source: "mystery-feed", values: wobble(20) }]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.stationsUsed).toBe(0);
    expect(r.flags).toContain("source-unclassified:mystery-feed");
  });

  it("settings can pick a single source instead of the blend", () => {
    const o = make([
      { station: "A", source: "openaq", values: wobble(20) },
      { station: "B", source: "airnow", dLat: 0.02, values: wobble(60) },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY, source: "airnow" });
    expect(r.aq.stationsUsed).toBe(1);
    expect(r.aq.pm25).toBeCloseTo(60, 0);
  });

  it("a single-source pick of a disabled source is refused, not obeyed", () => {
    const o = make([{ station: "A", source: "openaq", values: wobble(20) }, { station: "W", source: "waqi", values: wobble(200) }]);
    const r = buildCityAq(o, { now: NOW, city: CITY, source: "waqi" });
    expect(r.flags).toContain("source-disabled:waqi");
    expect(r.aq.pm25).toBeCloseTo(20, 0);
  });

  it("tier data: official first, aggregators and low-cost off, model is tier 4", () => {
    expect(aqTierOf("openaq")?.tier).toBe(1);
    expect(aqTierOf("airnow")?.enabled).toBe(true);
    expect(aqTierOf("waqi")).toMatchObject({ tier: 2, enabled: false });
    expect(aqTierOf("purpleair")).toMatchObject({ tier: 3, enabled: false });
    expect(aqTierOf("open-meteo-aq")).toMatchObject({ tier: 4, kind: "model" });
    expect(Object.keys(AQ_SOURCE_TIERS).length).toBeGreaterThan(5);
  });
});

describe("buildCityAq: modelled fallback", () => {
  const model = (values: Array<number | null>): Observation[] =>
    make([{ station: "grid", source: "open-meteo-aq", dLat: 0, values }]);

  it("falls back to the model when no station is fresh, labelled modelled, never observed", () => {
    const stale = make([{ station: "A", values: [null, null, null, null, 20, 21, 22] }]); // newest is 4 h old
    const r = buildCityAq([...stale, ...model(wobble(55, 6))], { now: NOW, city: CITY });
    expect(r.aq.kind).toBe("modelled");
    expect(r.aq.stationsUsed).toBe(0);
    expect(r.aq.nearestStationKm).toBeUndefined();
    expect(r.aq.pm25).toBeCloseTo(55, 0);
    expect(r.flags).toContain("modelled-fallback");
  });

  it("never blends the model with stations", () => {
    const o = [...make([{ station: "A", values: wobble(20) }]), ...model(wobble(300))];
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.kind).toBe("observed");
    expect(r.aq.pm25).toBeCloseTo(20, 0);
  });

  it("does not present stale, future or out-of-area model fields as current pollution", () => {
    const stale = model([null, null, null, 55, 56, 57]);
    const far = make([{ station: "far", source: "open-meteo-aq", dLat: 1, values: wobble(55) }]);
    const future = model([55]).map(o => ({ ...o, validAt: new Date(NOW.getTime() + 60_000).toISOString() }));
    for (const observations of [stale, far, future]) {
      const r = buildCityAq(observations, { now: NOW, city: CITY });
      expect(r.aq.kind).toBe("none");
      expect(r.aq.usAqi).toBeUndefined();
    }
  });

  it("a specific model or station selection cannot silently substitute another source", () => {
    const station = make([{ station: "A", values: wobble(20) }]);
    const grid = model(wobble(55));
    expect(buildCityAq([...station, ...grid], { now: NOW, city: CITY, source: "open-meteo-aq" }).aq).toMatchObject({ kind: "modelled", pm25: 55 });
    expect(buildCityAq(grid, { now: NOW, city: CITY, source: "openaq" }).aq.kind).toBe("none");
    expect(buildCityAq(station, { now: NOW, city: CITY, source: "open-meteo-aq" }).aq.kind).toBe("none");
  });

  it("with no stations and no model: kind none, no values, no index", () => {
    const r = buildCityAq([], { now: NOW, city: CITY });
    expect(r.aq.kind).toBe("none");
    expect(r.aq.stationsUsed).toBe(0);
    expect(r.aq.pm25).toBeUndefined();
    expect(r.aq.usAqi).toBeUndefined();
  });

  it("an index from sparse model data uses the latest modelled value and says so", () => {
    const sparse = make([{ station: "grid", source: "open-meteo-aq", dLat: 0, values: [60, null, null, 58, null, null, 55] }]);
    const r = buildCityAq(sparse, { now: NOW, city: CITY });
    expect(r.aq.kind).toBe("modelled");
    expect(r.aq.usAqi?.value).toBe(usSubIndex("pm25", 60)?.value);
    expect(r.flags).toContain("modelled-no-nowcast");
  });
});

describe("buildCityAq: events and QC", () => {
  it("keeps a real spike in the numbers and flags the event, never smoothing it away", () => {
    const quiet = [10.1, 11, 9.2, 10.4, 12, 10.3, 11.2, 9.1, 10.2, 12.1, 10.7, 11.4];
    const o = make([{ station: "A", values: [180, ...quiet, ...quiet] }]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.aq.pm25).toBe(180);
    expect(r.flags).toContain("event:pm-surge");
  });

  it("reports blocked observations through the QC summary and excludes them", () => {
    const o = make([
      { station: "A", values: wobble(20) },
      { station: "B", dLat: 0.02, values: [-5, ...wobble(20, 5)] },
    ]);
    const r = buildCityAq(o, { now: NOW, city: CITY });
    expect(r.detail.qc["qc:negative"]).toBe(1);
    expect(r.aq.pm25).toBeCloseTo(20, 0);
  });

  it("does not mutate its input", () => {
    const o = Object.freeze(make([{ station: "A", values: wobble(20) }]).map((x) => Object.freeze({ ...x, flags: Object.freeze([]) as unknown as string[] })));
    expect(() => buildCityAq(o, { now: NOW, city: CITY })).not.toThrow();
  });
});

describe("buildCityAq: local indices", () => {
  const set = (v: Record<string, number>) =>
    Object.entries(v).flatMap(([variable, base]) =>
      make([{ station: "A", variable: variable as Variable, values: wobble(base) }])
    );

  it("CPCB NAQI needs 3 pollutants incl. PM and returns the scale, value, band and method", () => {
    const o = set({ pm25_ugm3: 45, no2_ugm3: 30, so2_ugm3: 20 });
    const r = buildCityAq(o, { now: NOW, city: CITY, local: "cpcb" });
    expect(r.aq.local).toMatchObject({ scale: "CPCB NAQI", method: "cpcb-naqi/2014" });
    expect(r.aq.local!.value).toBeGreaterThan(70);
    expect(r.aq.local!.value).toBeLessThan(80);
  });

  it("CPCB with only PM2.5 gives no local index and says why", () => {
    const r = buildCityAq(set({ pm25_ugm3: 45 }), { now: NOW, city: CITY, local: "cpcb" });
    expect(r.aq.local).toBeUndefined();
    expect(r.flags).toContain("local-index-unavailable:fewer-than-3-pollutants");
  });

  it("EAQI uses the latest hourly values", () => {
    const r = buildCityAq(set({ pm25_ugm3: 60 }), { now: NOW, city: CITY, local: "eaqi" });
    expect(r.aq.local).toMatchObject({ scale: "EAQI", method: "eaqi/2024-17", band: "Poor" });
  });

  it("DAQI uses 24 h PM means", () => {
    const r = buildCityAq(set({ pm25_ugm3: 40 }), { now: NOW, city: CITY, local: "daqi" });
    expect(r.aq.local).toMatchObject({ scale: "UK DAQI", method: "uk-daqi/uk-air", value: 4, band: "Moderate" });
  });
});
