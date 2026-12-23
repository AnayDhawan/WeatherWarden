// @vitest-environment node
/** The four anchor cities build a valid CitySnapshot from recorded fixtures, and the failure paths never invent a number. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { FIXTURE_DIR, replayFetch, type Route } from "../sources/testing";
import { createCitySnapshotService } from "./service";
import { validateSnapshot } from "./validate";

const RECORDED_AT: string = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso;
const ANCHORS = ["singapore", "berlin", "new-york-city", "mumbai"] as const;
const KEYS: Record<string, Record<string, string>> = {
  "new-york-city": { AIRNOW_API_KEY: "TEST_KEY_NOT_REAL_airnow" },
  mumbai: { OPENAQ_API_KEY: "TEST_KEY_NOT_REAL_openaq", DATA_GOV_IN_API_KEY: "TEST_KEY_NOT_REAL_gov" },
};
const FAST = { WW_NEA_MIN_GAP_MS: "0" };

const SYNTH: Record<string, Route[]> = {
  "new-york-city": [{ match: /airnowapi\.org\/aq\/data/, file: "synthetic/airnow-new-york-city.json" }],
  mumbai: [
    { match: /api\.openaq\.org\/v3\/locations\?/, file: "synthetic/openaq-locations-mumbai.json" },
    { match: /api\.openaq\.org\/v3\/locations\/1001\/latest/, file: "synthetic/openaq-latest-1001.json" },
    { match: /api\.openaq\.org\/v3\/locations\/1002\/latest/, file: "synthetic/openaq-latest-1002.json" },
    { match: /api\.data\.gov\.in\/resource/, file: "synthetic/cpcb-mumbai.json" },
  ],
};

function service(slug: string, withKeys: boolean, now = RECORDED_AT) {
  const replay = replayFetch(SYNTH[slug] ?? []);
  const env = { ...FAST, ...(withKeys ? (KEYS[slug] ?? {}) : {}) };
  const svc = createCitySnapshotService({ fetch: replay.fetch, now: () => new Date(now), env, city: (s) => (ANCHORS.includes(s as never) ? cityQuery(s) : null) });
  return { svc, replay };
}

describe.each(ANCHORS)("%s snapshot from fixtures", (slug) => {
  it("is valid, small, honest about its sources, and leaks no key", async () => {
    const { svc, replay } = service(slug, true);
    const r = await svc.get(slug);
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    const s = r.snapshot;
    expect(validateSnapshot(s).ok).toBe(true);
    expect(s.city).toBe(slug);
    expect(s.now.temp.n).toBeGreaterThanOrEqual(1);
    expect(s.now.temp.method).toMatch(/^obs-/); // observed, not a model fill
    expect(s.now.temp.ageMin).toBeLessThan(120);
    expect(s.hourly.length).toBeGreaterThan(60);
    expect(s.daily.length).toBeGreaterThanOrEqual(2);
    for (const d of s.daily) expect(d.hiC).toBeGreaterThanOrEqual(d.loC);
    expect(Date.parse(s.now.sunrise)).toBeLessThan(Date.parse(s.now.sunset) + 24 * 3_600_000);
    // Condition and WMO code agree with the derivation (scene and text read the same object).
    expect(s.now.condition.intensity === 0).toBe(s.now.condition.precip === "none");
    // Provenance lists every source that was tried, with licence and attribution.
    const ids = s.provenance.map((p) => p.id);
    expect(ids).toContain("open-meteo-forecast");
    expect(ids).toContain("open-meteo-aq");
    for (const p of s.provenance) {
      expect(p.license).not.toBe("");
      expect(p.attribution).not.toBe("");
    }
    expect(s.provenance.find((p) => p.id === "open-meteo-forecast")?.ok).toBe(true);
    // Budget: <= 6 kB gzip per snapshot.
    expect(zlib.gzipSync(JSON.stringify(s)).length).toBeLessThanOrEqual(6 * 1024);
    // No key, no URL with a key.
    const text = JSON.stringify(r);
    expect(text).not.toMatch(/TEST_KEY_NOT_REAL/);
    expect(replay.misses).toEqual([]);
  });
});

describe("anchor specifics", () => {
  it("Singapore: many NEA stations, PM2.5 observed by region, no snow", async () => {
    const r = await service("singapore", false).svc.get("singapore");
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.snapshot.now.temp.n).toBeGreaterThanOrEqual(3);
    expect(r.snapshot.now.temp.method).toBe("obs-median/1");
    expect(r.snapshot.now.condition.precip).not.toBe("snow");
    // 12+ hourly NEA PM2.5 values by region give NowCast a history, so the headline US AQI exists and is observed.
    expect(r.snapshot.aq.kind).toBe("observed");
    expect(r.snapshot.aq.usAqi?.method).toMatch(/^us-aqi\//);
    expect(r.snapshot.provenance.some((p) => p.id === "aviationweather-metar")).toBe(false); // NEA covers Singapore
    expect(r.snapshot.provenance.find((p) => p.id === "openaq")?.ok).toBe(false); // no key: skipped, not failed
    expect(r.snapshot.provenance.find((p) => p.id === "openaq")?.note).toMatch(/skipped/);
  });

  it("Berlin: DWD stations count, Tegel (no data) is mentioned in provenance", async () => {
    const r = await service("berlin", false).svc.get("berlin");
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.snapshot.provenance.find((p) => p.id === "dwd-poi")?.note).toMatch(/10382/);
    // DWD data is 60 to 100 min behind, so the 60 min freshness rule often drops it; the EDDB METAR is the fresh anchor
    // (and is collapsed with DWD Berlin Brandenburg, the same site, when both are fresh).
    expect(r.snapshot.now.temp.n).toBeGreaterThanOrEqual(1);
    expect(r.snapshot.now.temp.ageMin).toBeLessThan(60);
    expect(r.snapshot.now.temp.method).toMatch(/^obs-/);
  });

  it("New York: a US AQI or an explicit modelled/none, never a silent number", async () => {
    const r = await service("new-york-city", true).svc.get("new-york-city");
    if (r.status !== "ok") throw new Error("expected ok");
    const aq = r.snapshot.aq;
    if (aq.usAqi) expect(aq.usAqi.method).toMatch(/^us-aqi\//);
    expect(["observed", "modelled", "none"]).toContain(aq.kind);
  });

  it("says how far the nearest temperature station is and whether each headline value is observed or modelled (QW4)", async () => {
    const sg = await service("singapore", false).svc.get("singapore");
    if (sg.status !== "ok") throw new Error("expected ok");
    expect(sg.snapshot.now.temp.nearestStationKm).toBeGreaterThan(0);
    expect(sg.snapshot.now.temp.nearestStationKm).toBeLessThan(40);
    expect(sg.snapshot.now.basis).toMatchObject({ temp: "observed", wind: "observed" });
    // no station reaches the city: the number is the model's, so no distance and "modelled"
    const lone = createCitySnapshotService({ fetch: replayFetch().fetch, now: () => new Date(RECORDED_AT), env: FAST, city: (s) => ({ ...cityQuery(s), radiusKm: 0.01 }) });
    const m = await lone.get("berlin");
    if (m.status !== "ok") throw new Error("expected ok");
    expect(m.snapshot.now.temp.method).toMatch(/^model-fill/);
    expect(m.snapshot.now.temp.nearestStationKm).toBeUndefined();
    expect(m.snapshot.now.basis?.temp).toBe("modelled");
  });

  it("Mumbai: the two fresh airport METARs (Juhu's newest is 1 h 45 min old and is dropped), so a median of two, not a single station", async () => {
    const r = await service("mumbai", true).svc.get("mumbai");
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.snapshot.now.temp.n).toBe(2);
    expect(r.snapshot.now.temp.method).toBe("obs-median/1");
    expect(r.snapshot.now.temp.flags).not.toContain("single-station");
    expect(r.snapshot.now.condition.precip).not.toBe("snow");
  });
});

describe("failure behaviour (BUILD_PLAN P9-06 groundwork)", () => {
  it("all sources down: no-live-data, no numbers", async () => {
    const down = (async () => new Response("nope", { status: 503 })) as typeof fetch;
    const svc = createCitySnapshotService({ fetch: down, now: () => new Date(RECORDED_AT), env: FAST, city: (s) => cityQuery(s) });
    const r = await svc.get("berlin");
    expect(r.status).toBe("no-live-data");
    if (r.status === "no-live-data") {
      expect(r.provenance.length).toBeGreaterThan(0);
      expect(r.provenance.every((p) => p.ok === false)).toBe(true);
    }
  });

  it("baseline model down but stations up: no snapshot (we need sun times and the model code)", async () => {
    const replay = replayFetch();
    const f = (async (u: RequestInfo | URL, i?: RequestInit) => (String(u).includes("api.open-meteo.com") ? new Response("x", { status: 500 }) : replay.fetch(u, i))) as typeof fetch;
    const svc = createCitySnapshotService({ fetch: f, now: () => new Date(RECORDED_AT), env: FAST, city: (s) => cityQuery(s) });
    const r = await svc.get("berlin");
    expect(r.status).toBe("no-live-data");
    if (r.status === "no-live-data") expect(r.reason).toBe("baseline-model-unavailable");
  });

  it("serves the last good snapshot while stale, then says no live data after the stale limit", async () => {
    let t = Date.parse(RECORDED_AT);
    const replay = replayFetch();
    let broken = false;
    const f = (async (u: RequestInfo | URL, i?: RequestInit) => (broken ? new Response("down", { status: 500 }) : replay.fetch(u, i))) as typeof fetch;
    const svc = createCitySnapshotService({ fetch: f, now: () => new Date(t), env: FAST, city: (s) => cityQuery(s), guard: undefined });
    const first = await svc.get("berlin");
    expect(first.status).toBe("ok");
    broken = true;
    t += 20 * 60_000;
    const second = await svc.get("berlin");
    expect(second.status).toBe("ok");
    if (second.status === "ok") expect(second.cache.state).toBe("stale");
    await svc.cache.idle();
    t += 45 * 60_000; // 65 min since the good snapshot
    const third = await svc.get("berlin");
    expect(third.status).toBe("no-live-data");
  });

  it("calls Open-Meteo once in 45 minutes but refreshes stations every 10 minutes (W1-26)", async () => {
    let t = Date.parse(RECORDED_AT);
    const replay = replayFetch();
    const svc = createCitySnapshotService({ fetch: replay.fetch, now: () => new Date(t), env: FAST, city: (s) => cityQuery(s) });
    const omCalls = () => replay.calls.filter((u) => u.includes("open-meteo.com")).length;
    const metarCalls = () => replay.calls.filter((u) => u.includes("aviationweather.gov")).length;
    await svc.get("berlin");
    const om = omCalls();
    expect(om).toBeGreaterThan(0);
    for (const minutes of [11, 22, 33, 44]) {
      t = Date.parse(RECORDED_AT) + minutes * 60_000;
      await svc.get("berlin");
      await svc.cache.idle();
    }
    expect(omCalls()).toBe(om);
    expect(metarCalls()).toBe(5);
    t = Date.parse(RECORDED_AT) + 56 * 60_000;
    await svc.get("berlin");
    await svc.cache.idle();
    expect(omCalls()).toBe(om * 2);
  });

  it("a half result (only the baseline call failed) is not reused: the next refresh asks again and recovers", async () => {
    let t = Date.parse(RECORDED_AT);
    const replay = replayFetch();
    let failBaselineOnce = true;
    const f = (async (u: RequestInfo | URL, i?: RequestInit) => {
      if (failBaselineOnce && String(u).includes("api.open-meteo.com") && String(u).includes("models=best_match")) {
        failBaselineOnce = false;
        return new Response("down", { status: 500 });
      }
      return replay.fetch(u, i);
    }) as typeof fetch;
    const svc = createCitySnapshotService({ fetch: f, now: () => new Date(t), env: FAST, city: (s) => cityQuery(s) });
    const first = await svc.get("berlin");
    expect(first.status).toBe("no-live-data"); // no baseline run, no snapshot
    t += 60_000;
    const second = await svc.get("berlin");
    expect(second.status).toBe("ok");
  });

  it("unknown city", async () => {
    const r = await service("berlin", false).svc.get("atlantis");
    expect(r.status).toBe("unknown-city");
  });
});

describe("validator", () => {
  it("rejects an invented-looking snapshot: missing provenance, out-of-range temp, bad enum", () => {
    const bad = validateSnapshot({ schema: 1, city: "x", asOf: "2026-01-01T00:00:00Z", generatedAt: "2026-01-01T00:00:00Z", tz: "UTC", now: { tempC: 999 }, hourly: [], daily: [], aq: { kind: "bogus" }, provenance: [] });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.join("\n")).toMatch(/now\.tempC/);
      expect(bad.errors.join("\n")).toMatch(/aq\.kind/);
      expect(bad.errors.join("\n")).toMatch(/provenance/);
    }
  });
});
