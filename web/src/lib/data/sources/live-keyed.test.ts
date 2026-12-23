// @vitest-environment node
// Real responses from the keyed sources, recorded 2026-12-23 17:34 UTC (record-keyed.test.ts), replayed at their own clock.
// They pin what the synthetic-from-docs fixtures only assumed: the field names, the units, and two facts found on the first live call.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { airnow, dropProvisionalHours, parseAirnow } from "./airnow";
import { openaq, parseLatest, pickLocations } from "./openaq";
import { FIXTURE_DIR, replayFetch, testContext } from "./testing";

const DIR = path.join(FIXTURE_DIR, "live-keyed");
const AT: string = JSON.parse(fs.readFileSync(path.join(DIR, "RECORDED_AT.json"), "utf8")).iso;
const read = (prefix: string) => JSON.parse(fs.readFileSync(path.join(DIR, fs.readdirSync(DIR).find((f) => f.startsWith(prefix) && f.endsWith(".json") && !f.endsWith(".meta.json"))!), "utf8"));
const FAKE = { AIRNOW_API_KEY: "TEST_KEY_NOT_REAL_airnow", OPENAQ_API_KEY: "TEST_KEY_NOT_REAL_openaq" };

describe("AirNow, real response (New York, 2026-12-23 17:34 UTC)", () => {
  const raw = read("www_airnowapi_org_aq_data");

  it("has the field names and units the adapter reads", () => {
    expect(Object.keys(raw[0])).toEqual(expect.arrayContaining(["Latitude", "Longitude", "UTC", "Parameter", "Unit", "Value", "SiteName", "FullAQSCode"]));
    expect(raw.every((r: { Unit: string; Parameter: string }) => r.Unit === "UG/M3" && r.Parameter === "PM2.5")).toBe(true);
    expect(raw[0].UTC).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("the newest stamp is a copy of the hour before: AirNow fills the hour in progress with the last value", () => {
    const stamps = [...new Set(raw.map((r: { UTC: string }) => r.UTC))].sort() as string[];
    const by = (s: string) => new Map(raw.filter((r: { UTC: string }) => r.UTC === s).map((r: { SiteName: string; Value: number }) => [r.SiteName, r.Value]));
    const share = (a: string, b: string) => {
      const x = by(a);
      const y = by(b);
      const both = [...x.keys()].filter((k) => y.has(k));
      return both.filter((k) => x.get(k) === y.get(k)).length / both.length;
    };
    expect(share(stamps.at(-2)!, stamps.at(-1)!)).toBeGreaterThan(0.9);
    for (let i = 1; i < stamps.length - 1; i++) expect(share(stamps[i - 1], stamps[i])).toBeLessThan(0.3);
  });

  it("the adapter keeps the finished hours and drops the copy", async () => {
    const replay = replayFetch([], DIR);
    const r = await airnow.fetch(cityQuery("new-york-city"), testContext(replay.fetch, AT, FAKE));
    expect(replay.misses).toEqual([]);
    expect(r.ok).toBe(true);
    const newest = r.observations.reduce((m, o) => (o.validAt > m ? o.validAt : m), "");
    expect(Date.parse(newest)).toBeLessThanOrEqual(Date.parse(AT));
    expect(newest).toBe("2026-12-23T17:00:00.000Z"); // the 16:00-17:00 hour, the last finished one
    expect(r.extras?.notes?.[0]).toMatch(/dropped/);
    for (const o of r.observations) {
      expect(o.variable).toBe("pm25_ugm3");
      expect(o.windowMin).toBe(60);
      expect(o.flags).toContain("preliminary");
    }
    expect(new Set(r.observations.map((o) => o.stationId)).size).toBeGreaterThanOrEqual(10);
  });

  it("an hour later the copy of the then newest hour is dropped even though the hour is over (the real values arrive 10 to 30 minutes after)", () => {
    const { observations } = parseAirnow(raw);
    const later = new Date("2026-12-23T18:05:00Z"); // 17:00 stamp is over but is still the copy
    const { kept, dropped } = dropProvisionalHours(observations, later);
    expect(dropped).toBeGreaterThan(10);
    expect(kept.reduce((m, o) => (o.validAt > m ? o.validAt : m), "")).toBe("2026-12-23T17:00:00.000Z");
  });

  it("one monitor only (the Mumbai and Delhi consulate and embassy): a newest value equal to the one before is not trusted for the first half hour after the hour ends", () => {
    const one = (v: number, at: string) => ({ variable: "pm25_ugm3" as const, value: v, validAt: at, windowMin: 60, source: "airnow", stationId: "m", lat: 19, lon: 72.8, flags: [] as string[] });
    const same = [one(80, "2026-12-23T16:00:00.000Z"), one(80, "2026-12-23T17:00:00.000Z")];
    expect(dropProvisionalHours(same, new Date("2026-12-23T17:20:00Z")).dropped).toBe(1);
    expect(dropProvisionalHours(same, new Date("2026-12-23T17:40:00Z")).dropped).toBe(0);
    expect(dropProvisionalHours([one(80, "2026-12-23T16:00:00.000Z"), one(83, "2026-12-23T17:00:00.000Z")], new Date("2026-12-23T17:20:00Z")).dropped).toBe(0);
  });

  it("a genuine newest hour is kept", () => {
    const { observations } = parseAirnow(raw);
    const real = observations.map((o) => (o.validAt === "2026-12-23T18:00:00.000Z" ? { ...o, value: o.value + 1.5 } : o));
    expect(dropProvisionalHours(real, new Date("2026-12-23T18:30:00Z")).dropped).toBe(0);
  });
});

describe("OpenAQ, real responses (Mumbai, 2026-12-23 17:34 UTC)", () => {
  const locations = read("api_openaq_org_v3_locations__");

  it("has the field names the adapter reads, and licences are almost always null", () => {
    const l = locations.results[0];
    expect(Object.keys(l)).toEqual(expect.arrayContaining(["id", "coordinates", "sensors", "licenses", "isMonitor", "datetimeLast", "provider", "distance"]));
    expect(l.sensors[0]).toMatchObject({ id: expect.any(Number), parameter: { name: expect.any(String), units: expect.any(String) } });
    expect(locations.results.filter((x: { licenses: unknown }) => x.licenses).length).toBeLessThanOrEqual(2);
    const latest = read("api_openaq_org_v3_locations_6945_latest__").results[0];
    expect(latest).toMatchObject({ datetime: { utc: expect.any(String) }, value: expect.any(Number), sensorsId: expect.any(Number), locationsId: 6945 });
  });

  it("only 1 of 39 monitors had reported within 3 hours, and the adapter picks only live ones", () => {
    const at = new Date(AT);
    const all = pickLocations(locations, cityQuery("mumbai"));
    expect(all.picked).toHaveLength(6);
    const live = pickLocations(locations, cityQuery("mumbai"), at);
    expect(live.silent).toBeGreaterThanOrEqual(30);
    expect(live.picked.length).toBeLessThanOrEqual(3);
    for (const p of live.picked) expect(at.getTime() - Date.parse(p.datetimeLast!.utc!)).toBeLessThanOrEqual(180 * 60_000);
  });

  it("the adapter asks for the live monitor only and says how many it skipped", async () => {
    const replay = replayFetch([], DIR);
    const r = await openaq.fetch(cityQuery("mumbai"), testContext(replay.fetch, AT, FAKE));
    expect(replay.misses).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.extras?.requestUrls?.length).toBeLessThanOrEqual(4); // one list call and the live monitors, not six latest calls
    expect(r.extras?.notes?.join(" ")).toMatch(/skipped: no reading in the last 3 h/);
    for (const o of r.observations) expect(["pm25_ugm3", "pm10_ugm3", "o3_ugm3", "no2_ugm3", "so2_ugm3", "co_mgm3"]).toContain(o.variable);
  });

  it("parses a real, stale CPCB monitor's values correctly even though the adapter no longer asks for it", () => {
    const loc = locations.results.find((x: { id: number }) => x.id === 6945);
    const obs = parseLatest(loc, read("api_openaq_org_v3_locations_6945_latest__"));
    expect(obs.length).toBeGreaterThan(3);
    expect(obs.every((o) => o.value >= 0 && Number.isFinite(Date.parse(o.validAt)))).toBe(true);
  });
});
