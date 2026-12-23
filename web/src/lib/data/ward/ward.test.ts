// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { createCitySnapshotService } from "../snapshot/service";
import { FIXTURE_DIR, replayFetch } from "../sources/testing";
import type { CitySnapshot } from "../types";
import { buildWardSnapshot } from "./ward";

const T = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso as string;
const WARD = { id: "F-S", name: "F/S", areas: ["Parel"] };

async function city(slug: string): Promise<CitySnapshot> {
  const svc = createCitySnapshotService({ fetch: replayFetch().fetch, now: () => new Date(T), env: { WW_NEA_MIN_GAP_MS: "0" }, city: (s) => cityQuery(s) });
  const r = await svc.get(slug);
  if (r.status !== "ok") throw new Error(`${slug}: ${r.status}`);
  return r.snapshot;
}

describe("buildWardSnapshot", () => {
  it("is the city's own numbers, labelled basis city, with the station distance", async () => {
    const c = await city("mumbai");
    const w = buildWardSnapshot(WARD, c);
    expect(w.basis).toBe("city");
    expect(w.ward).toEqual({ id: "F-S", name: "F/S", areas: ["Parel"] });
    expect(w.temperature.tempC).toBe(c.now.tempC);
    expect(w.temperature.kind).toBe("observed");
    expect(w.temperature.nearestStationKm).toBe(c.now.temp.nearestStationKm);
    expect(w.temperature.nearestStationKm).toBeGreaterThan(0);
    expect(w.wind.windKmh).toBe(c.now.windKmh);
    expect(w.aq).toBe(c.aq);
    expect(w.provenance).toBe(c.provenance);
  });

  it("modelled is true when air quality is modelled, whatever the weather is", async () => {
    const c = await city("mumbai");
    expect(c.aq.kind).toBe("modelled");
    expect(buildWardSnapshot(WARD, c).modelled).toBe(true);
  });

  it("modelled is false only when every value is a station reading", async () => {
    const c = await city("singapore");
    const stations = { ...c, aq: { ...c.aq, kind: "observed" as const }, now: { ...c.now, basis: { temp: "observed" as const, wind: "observed" as const, rh: "observed" as const } } };
    expect(buildWardSnapshot(WARD, stations).modelled).toBe(false);
    for (const k of ["temp", "wind", "rh"] as const) {
      const one = { ...stations, now: { ...stations.now, basis: { ...stations.now.basis, [k]: "modelled" } } } as CitySnapshot;
      expect(buildWardSnapshot(WARD, one).modelled, k).toBe(true);
    }
  });

  it("a modelled temperature has no station distance, never a made-up one", async () => {
    const c = await city("berlin");
    const m = { ...c, now: { ...c.now, temp: { ...c.now.temp, method: "model-fill/x", nearestStationKm: undefined }, basis: { temp: "modelled" as const, wind: "modelled" as const } } };
    const w = buildWardSnapshot(WARD, m);
    expect(w.temperature.kind).toBe("modelled");
    expect(w.temperature.nearestStationKm).toBeNull();
    expect(w.modelled).toBe(true);
  });

  it("a snapshot from before the labels existed gets the cautious label, except temperature, which its method id tells", async () => {
    const c = await city("singapore");
    const old = { ...c, now: { ...c.now, basis: undefined } } as CitySnapshot;
    const w = buildWardSnapshot(WARD, old);
    expect(w.temperature.kind).toBe("observed");
    expect(w.wind.kind).toBe("modelled");
    expect(w.humidity?.kind).toBe("modelled");
  });

  it("adds no key that only a ward-level source could fill", async () => {
    const w = buildWardSnapshot(WARD, await city("mumbai"));
    expect(Object.keys(w).sort()).toEqual(["aq", "asOf", "basis", "city", "condition", "generatedAt", "humidity", "modelled", "provenance", "schema", "temperature", "tz", "ward", "wind"]);
    expect(JSON.stringify(w)).not.toMatch(/hvi|rank|vulnerab/i);
  });
});
